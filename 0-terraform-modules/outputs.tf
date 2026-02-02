# =============================================================================
# Terraform Outputs
# =============================================================================
# This file exports important values needed to connect to the created resources.
# Sensitive values are marked and will be hidden in terraform output.
# =============================================================================

# -----------------------------------------------------------------------------
# Network Outputs
# -----------------------------------------------------------------------------
output "vpc_id" {
  description = "The ID of the VPC network"
  value       = local.vpc_id
}

output "vpc_name" {
  description = "The name of the VPC network"
  value       = local.vpc_name
}

output "subnet_id" {
  description = "The ID of the main subnet"
  value       = var.create_vpc ? google_compute_subnetwork.main_subnet[0].id : null
}

# -----------------------------------------------------------------------------
# Cloud SQL Outputs
# -----------------------------------------------------------------------------
output "cloudsql_instance_name" {
  description = "The name of the Cloud SQL instance"
  value       = var.enable_cloudsql ? google_sql_database_instance.postgres[0].name : null
}

output "cloudsql_instance_connection_name" {
  description = "The connection name for Cloud SQL (project:region:instance)"
  value       = var.enable_cloudsql ? google_sql_database_instance.postgres[0].connection_name : null
}

output "cloudsql_private_ip" {
  description = "The private IP address of the Cloud SQL instance"
  value       = var.enable_cloudsql ? google_sql_database_instance.postgres[0].private_ip_address : null
}

output "cloudsql_public_ip" {
  description = "The public IP address of the Cloud SQL instance (if enabled)"
  value       = var.enable_cloudsql && var.cloudsql_enable_public_ip ? google_sql_database_instance.postgres[0].public_ip_address : null
}

output "cloudsql_database_name" {
  description = "The name of the database in Cloud SQL"
  value       = var.enable_cloudsql ? google_sql_database.rag_database[0].name : null
}

output "cloudsql_user_name" {
  description = "The database user name for Cloud SQL"
  value       = var.enable_cloudsql ? google_sql_user.rag_user[0].name : null
}

output "cloudsql_user_password" {
  description = "The database user password for Cloud SQL"
  value       = var.enable_cloudsql ? local.cloudsql_password : null
  sensitive   = true
}

output "cloudsql_connection_string" {
  description = "PostgreSQL connection string for Cloud SQL (password redacted)"
  value       = var.enable_cloudsql ? "postgresql://${google_sql_user.rag_user[0].name}:<PASSWORD>@${var.cloudsql_enable_public_ip ? google_sql_database_instance.postgres[0].public_ip_address : google_sql_database_instance.postgres[0].private_ip_address}:5432/${google_sql_database.rag_database[0].name}" : null
}

# -----------------------------------------------------------------------------
# AlloyDB Outputs
# -----------------------------------------------------------------------------
output "alloydb_cluster_id" {
  description = "The ID of the AlloyDB cluster"
  value       = var.enable_alloydb ? google_alloydb_cluster.rag_cluster[0].cluster_id : null
}

output "alloydb_cluster_name" {
  description = "The full resource name of the AlloyDB cluster"
  value       = var.enable_alloydb ? google_alloydb_cluster.rag_cluster[0].name : null
}

output "alloydb_instance_id" {
  description = "The ID of the AlloyDB primary instance"
  value       = var.enable_alloydb ? google_alloydb_instance.primary[0].instance_id : null
}

output "alloydb_private_ip" {
  description = "The private IP address of the AlloyDB instance"
  value       = var.enable_alloydb ? google_alloydb_instance.primary[0].ip_address : null
}

output "alloydb_public_ip" {
  description = "The public IP address of the AlloyDB instance (if enabled)"
  value       = var.enable_alloydb && var.alloydb_enable_public_ip ? google_alloydb_instance.primary[0].public_ip_address : null
}

output "alloydb_user_name" {
  description = "The RAG application user for AlloyDB"
  value       = var.enable_alloydb ? "rag_user" : null
}

output "alloydb_admin_user_name" {
  description = "The initial admin user for AlloyDB"
  value       = var.enable_alloydb ? var.alloydb_initial_user : null
}

output "alloydb_user_password" {
  description = "The password for AlloyDB users (same for admin and rag_user)"
  value       = var.enable_alloydb ? local.alloydb_password : null
  sensitive   = true
}

output "alloydb_connection_string_private" {
  description = "PostgreSQL connection string for AlloyDB using private IP (password redacted)"
  value       = var.enable_alloydb ? "postgresql://rag_user:<PASSWORD>@${google_alloydb_instance.primary[0].ip_address}:5432/postgres?sslmode=require" : null
}

output "alloydb_connection_string_public" {
  description = "PostgreSQL connection string for AlloyDB using public IP (password redacted)"
  value       = var.enable_alloydb && var.alloydb_enable_public_ip ? "postgresql://rag_user:<PASSWORD>@${google_alloydb_instance.primary[0].public_ip_address}:5432/postgres?sslmode=require" : null
}

# -----------------------------------------------------------------------------
# Vector Search Outputs
# -----------------------------------------------------------------------------
output "vector_search_bucket_name" {
  description = "The name of the GCS bucket for Vector Search data"
  value       = var.enable_vector_search ? google_storage_bucket.vector_search_bucket[0].name : null
}

output "vector_search_bucket_url" {
  description = "The GCS URL for the Vector Search data bucket"
  value       = var.enable_vector_search ? "gs://${google_storage_bucket.vector_search_bucket[0].name}" : null
}

output "vector_search_index_id" {
  description = "The ID of the Vector Search index"
  value       = var.enable_vector_search ? google_vertex_ai_index.rag_index[0].id : null
}

output "vector_search_index_name" {
  description = "The display name of the Vector Search index"
  value       = var.enable_vector_search ? google_vertex_ai_index.rag_index[0].display_name : null
}

output "vector_search_endpoint_id" {
  description = "The ID of the Vector Search endpoint"
  value       = var.enable_vector_search ? google_vertex_ai_index_endpoint.rag_endpoint[0].id : null
}

output "vector_search_endpoint_public_domain" {
  description = "The public domain name for the Vector Search endpoint"
  value       = var.enable_vector_search ? google_vertex_ai_index_endpoint.rag_endpoint[0].public_endpoint_domain_name : null
}

output "vector_search_deployed_index_id" {
  description = "The ID of the deployed index"
  value       = var.enable_vector_search ? google_vertex_ai_index_endpoint_deployed_index.deployed_rag_index[0].deployed_index_id : null
}

# -----------------------------------------------------------------------------
# Helper Outputs for Application Configuration
# -----------------------------------------------------------------------------
output "gcp_project_id" {
  description = "The GCP project ID"
  value       = var.project_id
}

output "gcp_region" {
  description = "The GCP region"
  value       = var.region
}

output "resource_name_prefix" {
  description = "The prefix used for all resource names"
  value       = local.resource_name_prefix
}
