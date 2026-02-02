# =============================================================================
# AlloyDB PostgreSQL Configuration
# =============================================================================
# This file creates an AlloyDB cluster and primary instance configured for RAG:
# - PostgreSQL 16 compatible
# - pgvector extension support for vector similarity search
# - Public IP enabled for easy access during POC
# - SSL encryption required
# =============================================================================

# -----------------------------------------------------------------------------
# Random Password Generation (if not provided)
# -----------------------------------------------------------------------------
resource "random_password" "alloydb_password" {
  count = var.enable_alloydb && var.alloydb_initial_password == "" ? 1 : 0

  length           = 32
  special          = true
  override_special = "!#$%&*()-_=+[]{}<>:?"
}

locals {
  alloydb_password = var.alloydb_initial_password != "" ? var.alloydb_initial_password : (
    var.enable_alloydb ? random_password.alloydb_password[0].result : ""
  )
}

# -----------------------------------------------------------------------------
# AlloyDB Cluster
# -----------------------------------------------------------------------------
resource "google_alloydb_cluster" "rag_cluster" {
  count = var.enable_alloydb ? 1 : 0

  cluster_id       = "${local.resource_name_prefix}-alloydb-${local.unique_suffix}"
  location         = var.region
  database_version = var.alloydb_database_version
  project          = var.project_id

  # Network Configuration - Required for AlloyDB
  network_config {
    network = local.vpc_id
  }

  # Initial Admin User
  initial_user {
    user     = var.alloydb_initial_user
    password = local.alloydb_password
  }

  # Automated Backup Policy - Disabled for POC
  automated_backup_policy {
    enabled = false
  }

  # Deletion protection - set to false for POC
  deletion_policy = "FORCE"

  depends_on = [
    google_service_networking_connection.private_vpc_connection,
    google_project_service.required_apis,
  ]
}

# -----------------------------------------------------------------------------
# AlloyDB Primary Instance
# -----------------------------------------------------------------------------
resource "google_alloydb_instance" "primary" {
  count = var.enable_alloydb ? 1 : 0

  cluster       = google_alloydb_cluster.rag_cluster[0].name
  instance_id   = "${local.resource_name_prefix}-alloydb-primary"
  instance_type = "PRIMARY"

  # Machine Configuration
  machine_config {
    cpu_count = var.alloydb_cpu_count
  }

  # Network Configuration - Public IP for POC access
  network_config {
    enable_public_ip = var.alloydb_enable_public_ip
  }

  # Client Connection Configuration - SSL Required
  client_connection_config {
    require_connectors = false
    ssl_config {
      ssl_mode = var.alloydb_require_ssl ? "ENCRYPTED_ONLY" : "ALLOW_UNENCRYPTED_AND_ENCRYPTED"
    }
  }

  # Database Flags for pgvector and performance tuning
  database_flags = {
    # Enable pgvector extension
    "alloydb.enable_pgvector" = "on"
    # Memory settings for vector operations
    "work_mem"                        = "256MB"
    "maintenance_work_mem"            = "512MB"
    "max_parallel_workers_per_gather" = "2"
  }

  depends_on = [
    google_alloydb_cluster.rag_cluster,
    google_service_networking_connection.private_vpc_connection,
  ]
}

# -----------------------------------------------------------------------------
# AlloyDB User for RAG Application
# -----------------------------------------------------------------------------
resource "google_alloydb_user" "rag_user" {
  count = var.enable_alloydb ? 1 : 0

  cluster        = google_alloydb_cluster.rag_cluster[0].name
  user_id        = "rag_user"
  user_type      = "ALLOYDB_BUILT_IN"
  password       = local.alloydb_password
  database_roles = ["alloydbsuperuser"]

  depends_on = [google_alloydb_instance.primary]
}
