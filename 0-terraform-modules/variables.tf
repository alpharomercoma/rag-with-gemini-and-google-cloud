# =============================================================================
# Variables Definition
# =============================================================================

# -----------------------------------------------------------------------------
# General Configuration
# -----------------------------------------------------------------------------
variable "project_id" {
  description = "The GCP project ID where resources will be created"
  type        = string
}

variable "region" {
  description = "The GCP region for resources"
  type        = string
  default     = "asia-southeast1"
}

variable "resource_name_prefix" {
  description = "Prefix for all resource names"
  type        = string
  default     = "rag-with-gemini-and-google-cloud"
}

# -----------------------------------------------------------------------------
# Network Configuration
# -----------------------------------------------------------------------------
variable "create_vpc" {
  description = "Whether to create a new VPC network or use an existing one"
  type        = bool
  default     = true
}

variable "existing_vpc_name" {
  description = "Name of existing VPC to use (if create_vpc is false)"
  type        = string
  default     = ""
}

# -----------------------------------------------------------------------------
# Cloud SQL Configuration
# -----------------------------------------------------------------------------
variable "enable_cloudsql" {
  description = "Whether to create Cloud SQL resources"
  type        = bool
  default     = true
}

variable "cloudsql_database_version" {
  description = "PostgreSQL version for Cloud SQL"
  type        = string
  default     = "POSTGRES_17"
}

variable "cloudsql_tier" {
  description = "Machine type for Cloud SQL instance"
  type        = string
  default     = "db-custom-1-3840"
}

variable "cloudsql_disk_size" {
  description = "Disk size in GB for Cloud SQL"
  type        = number
  default     = 10
}

variable "cloudsql_disk_type" {
  description = "Disk type for Cloud SQL (PD_SSD or PD_HDD)"
  type        = string
  default     = "PD_SSD"
}

variable "cloudsql_availability_type" {
  description = "Availability type for Cloud SQL (ZONAL or REGIONAL)"
  type        = string
  default     = "ZONAL"
}

variable "cloudsql_database_name" {
  description = "Name of the database to create in Cloud SQL"
  type        = string
  default     = "rag_embeddings"
}

variable "cloudsql_user_name" {
  description = "Database user name for Cloud SQL"
  type        = string
  default     = "rag_user"
}

variable "cloudsql_user_password" {
  description = "Database user password for Cloud SQL (leave empty to auto-generate)"
  type        = string
  default     = ""
  sensitive   = true
}

variable "cloudsql_enable_public_ip" {
  description = "Whether to enable public IP for Cloud SQL"
  type        = bool
  default     = true
}

# -----------------------------------------------------------------------------
# AlloyDB Configuration
# -----------------------------------------------------------------------------
variable "enable_alloydb" {
  description = "Whether to create AlloyDB resources"
  type        = bool
  default     = true
}

variable "alloydb_database_version" {
  description = "PostgreSQL version for AlloyDB"
  type        = string
  default     = "POSTGRES_16"
}

variable "alloydb_cpu_count" {
  description = "Number of CPUs for AlloyDB instance"
  type        = number
  default     = 2
}

variable "alloydb_machine_type" {
  description = "Machine type for AlloyDB instance (e.g., c4a-highmem-1)"
  type        = string
  default     = ""
}

variable "alloydb_enable_public_ip" {
  description = "Whether to enable public IP for AlloyDB"
  type        = bool
  default     = true
}

variable "alloydb_require_ssl" {
  description = "Whether to require SSL for AlloyDB connections"
  type        = bool
  default     = true
}

variable "alloydb_initial_user" {
  description = "Initial admin user for AlloyDB"
  type        = string
  default     = "postgres"
}

variable "alloydb_initial_password" {
  description = "Initial admin password for AlloyDB (leave empty to auto-generate)"
  type        = string
  default     = ""
  sensitive   = true
}

# -----------------------------------------------------------------------------
# Vertex AI Vector Search Configuration
# -----------------------------------------------------------------------------
variable "enable_vector_search" {
  description = "Whether to create Vertex AI Vector Search resources"
  type        = bool
  default     = true
}

variable "vector_search_dimensions" {
  description = "Number of dimensions for vector embeddings (Gemini text-embedding-004 uses 768)"
  type        = number
  default     = 3072
}

variable "vector_search_approximate_neighbors_count" {
  description = "Number of approximate neighbors to return"
  type        = number
  default     = 10
}

variable "vector_search_distance_measure_type" {
  description = "Distance measure type (DOT_PRODUCT_DISTANCE, COSINE_DISTANCE, SQUARED_L2_DISTANCE)"
  type        = string
  default     = "DOT_PRODUCT_DISTANCE"
}

variable "vector_search_shard_size" {
  description = "Shard size (SHARD_SIZE_SMALL, SHARD_SIZE_MEDIUM, SHARD_SIZE_LARGE)"
  type        = string
  default     = "SHARD_SIZE_MEDIUM"
}

variable "vector_search_index_update_method" {
  description = "Index update method (BATCH_UPDATE or STREAM_UPDATE)"
  type        = string
  default     = "STREAM_UPDATE"
}

variable "vector_search_leaf_node_embedding_count" {
  description = "Number of embeddings per leaf node for Tree-AH algorithm"
  type        = number
  default     = 1000
}

variable "vector_search_leaf_nodes_to_search_percent" {
  description = "Percentage of leaf nodes to search"
  type        = number
  default     = 10
}

variable "vector_search_public_endpoint" {
  description = "Whether to create a public endpoint for Vector Search"
  type        = bool
  default     = true
}

# -----------------------------------------------------------------------------
# Authorized Networks for Public Access
# -----------------------------------------------------------------------------
variable "authorized_networks" {
  description = "List of authorized networks for database access"
  type = list(object({
    name  = string
    value = string
  }))
  default = []
}
