# =============================================================================
# Cloud SQL PostgreSQL Configuration
# =============================================================================
# This file creates a Cloud SQL PostgreSQL instance configured for RAG with:
# - pgvector extension for vector similarity search
# - Public IP enabled for easy access during POC (configurable)
# - SSL encryption required
# - Enterprise edition for production workloads
# =============================================================================

# -----------------------------------------------------------------------------
# Random Password Generation (if not provided)
# -----------------------------------------------------------------------------
resource "random_password" "cloudsql_password" {
  count = var.enable_cloudsql && var.cloudsql_user_password == "" ? 1 : 0

  length           = 32
  special          = true
  override_special = "!#$%&*()-_=+[]{}<>:?"
}

locals {
  cloudsql_password = var.cloudsql_user_password != "" ? var.cloudsql_user_password : (
    var.enable_cloudsql ? random_password.cloudsql_password[0].result : ""
  )
}

# -----------------------------------------------------------------------------
# Cloud SQL PostgreSQL Instance
# -----------------------------------------------------------------------------
resource "google_sql_database_instance" "postgres" {
  count = var.enable_cloudsql ? 1 : 0

  name             = "${local.resource_name_prefix}-cloudsql-${local.unique_suffix}"
  database_version = var.cloudsql_database_version
  region           = var.region
  project          = var.project_id

  # Deletion protection - set to false for POC, true for production
  deletion_protection = false

  settings {
    tier              = var.cloudsql_tier
    availability_type = var.cloudsql_availability_type
    edition           = "ENTERPRISE"

    # Disk Configuration
    disk_size       = var.cloudsql_disk_size
    disk_type       = var.cloudsql_disk_type
    disk_autoresize = true

    # IP Configuration - Public or Private IP
    ip_configuration {
      ipv4_enabled                                  = var.cloudsql_enable_public_ip
      private_network                               = local.vpc_id
      enable_private_path_for_google_cloud_services = true

      # Authorized networks for public IP access
      dynamic "authorized_networks" {
        for_each = var.cloudsql_enable_public_ip ? var.authorized_networks : []
        content {
          name  = authorized_networks.value.name
          value = authorized_networks.value.value
        }
      }
    }

    # Backup Configuration - Manual for POC
    backup_configuration {
      enabled                        = false
      point_in_time_recovery_enabled = false
    }

    # Database Flags for pgvector and performance
    database_flags {
      name  = "cloudsql.enable_pgvector"
      value = "on"
    }

    # Memory and connection settings
    database_flags {
      name  = "max_connections"
      value = "100"
    }

    # Maintenance Window
    maintenance_window {
      day          = 7 # Sunday
      hour         = 3 # 3 AM
      update_track = "stable"
    }

    # Insights for monitoring
    insights_config {
      query_insights_enabled  = true
      query_plans_per_minute  = 5
      query_string_length     = 1024
      record_application_tags = true
      record_client_address   = true
    }
  }

  depends_on = [
    google_service_networking_connection.private_vpc_connection,
    google_project_service.required_apis,
  ]
}

# -----------------------------------------------------------------------------
# Cloud SQL Database
# -----------------------------------------------------------------------------
resource "google_sql_database" "rag_database" {
  count = var.enable_cloudsql ? 1 : 0

  name     = var.cloudsql_database_name
  instance = google_sql_database_instance.postgres[0].name
  project  = var.project_id
}

# -----------------------------------------------------------------------------
# Cloud SQL User
# -----------------------------------------------------------------------------
resource "google_sql_user" "rag_user" {
  count = var.enable_cloudsql ? 1 : 0

  name     = var.cloudsql_user_name
  instance = google_sql_database_instance.postgres[0].name
  password = local.cloudsql_password
  project  = var.project_id
}
