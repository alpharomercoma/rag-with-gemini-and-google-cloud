# =============================================================================
# Vertex AI Vector Search Configuration
# =============================================================================
# This file creates Vertex AI Vector Search resources for RAG:
# - GCS bucket for index data storage
# - Vector Search Index with Tree-AH algorithm
# - Public Index Endpoint for querying
# - Deployed Index connecting the index to the endpoint
# =============================================================================

# -----------------------------------------------------------------------------
# Cloud Storage Bucket for Vector Index Data
# -----------------------------------------------------------------------------
resource "google_storage_bucket" "vector_search_bucket" {
  count = var.enable_vector_search ? 1 : 0

  name     = "${local.resource_name_prefix}-vector-search-${local.unique_suffix}"
  location = var.region
  project  = var.project_id

  # Uniform bucket-level access for security
  uniform_bucket_level_access = true

  # Lifecycle rule to manage old data
  lifecycle_rule {
    condition {
      age = 90
    }
    action {
      type = "Delete"
    }
  }

  # Force destroy for POC - set to false for production
  force_destroy = true

  depends_on = [google_project_service.required_apis]
}

# -----------------------------------------------------------------------------
# Create Initial Empty Index Data File
# -----------------------------------------------------------------------------
# Vector Search requires initial data to create an index.
# This creates a placeholder that will be replaced with actual embeddings.
# -----------------------------------------------------------------------------
resource "google_storage_bucket_object" "initial_embeddings" {
  count = var.enable_vector_search ? 1 : 0

  name   = "contents/initial_data.json"
  bucket = google_storage_bucket.vector_search_bucket[0].name

  # Initial empty vector data - will be replaced with actual embeddings
  # Format: JSONL with id, embedding array, and optional restricts
  content = <<-EOF
{"id": "init_1", "embedding": [${join(", ", [for i in range(var.vector_search_dimensions) : "0.0"])}]}
EOF
}

# -----------------------------------------------------------------------------
# Vertex AI Vector Search Index
# -----------------------------------------------------------------------------
resource "google_vertex_ai_index" "rag_index" {
  count = var.enable_vector_search ? 1 : 0

  region       = var.region
  display_name = "${local.resource_name_prefix}-index"
  description  = "Vector Search index for RAG with Gemini embeddings"
  project      = var.project_id

  labels = {
    environment = "poc"
    purpose     = "rag-embeddings"
  }

  metadata {
    contents_delta_uri = "gs://${google_storage_bucket.vector_search_bucket[0].name}/contents"

    config {
      # Dimensions must match Gemini embedding model output
      # text-embedding-004: 768 dimensions (default)
      # text-embedding-005: 768 or 3072 dimensions
      dimensions = var.vector_search_dimensions

      # Number of approximate neighbors to consider
      approximate_neighbors_count = var.vector_search_approximate_neighbors_count

      # Distance measure for similarity calculation
      # DOT_PRODUCT_DISTANCE: Best for normalized vectors (Gemini embeddings)
      # COSINE_DISTANCE: Alternative for similarity
      # SQUARED_L2_DISTANCE: Euclidean distance
      distance_measure_type = var.vector_search_distance_measure_type

      # Shard size affects performance and cost
      shard_size = var.vector_search_shard_size

      # Tree-AH Algorithm Configuration
      # Optimized for high-dimensional vector search
      algorithm_config {
        tree_ah_config {
          # Number of embeddings stored in each leaf node
          leaf_node_embedding_count = var.vector_search_leaf_node_embedding_count

          # Percentage of leaf nodes to search (higher = more accurate, slower)
          leaf_nodes_to_search_percent = var.vector_search_leaf_nodes_to_search_percent
        }
      }
    }
  }

  # Index update method
  # STREAM_UPDATE: Real-time updates (higher cost)
  # BATCH_UPDATE: Periodic batch updates (lower cost)
  index_update_method = var.vector_search_index_update_method

  # Extended timeouts for large index operations
  timeouts {
    create = "2h"
    update = "1h"
  }

  depends_on = [
    google_storage_bucket_object.initial_embeddings,
    google_project_service.required_apis,
  ]
}

# -----------------------------------------------------------------------------
# Vertex AI Vector Search Index Endpoint
# -----------------------------------------------------------------------------
resource "google_vertex_ai_index_endpoint" "rag_endpoint" {
  count = var.enable_vector_search ? 1 : 0

  display_name = "${local.resource_name_prefix}-endpoint"
  description  = "Public endpoint for RAG vector similarity search"
  region       = var.region
  project      = var.project_id

  labels = {
    environment = "poc"
    purpose     = "rag-embeddings"
  }

  # Enable public endpoint for POC
  # For production, consider VPC peering or Private Service Connect
  public_endpoint_enabled = var.vector_search_public_endpoint

  depends_on = [google_project_service.required_apis]
}

# -----------------------------------------------------------------------------
# Deploy Index to Endpoint
# -----------------------------------------------------------------------------
# Note: Deploying an index to an endpoint is a long-running operation
# and may take 30+ minutes to complete.
# -----------------------------------------------------------------------------
resource "google_vertex_ai_index_endpoint_deployed_index" "deployed_rag_index" {
  count = var.enable_vector_search ? 1 : 0

  index_endpoint    = google_vertex_ai_index_endpoint.rag_endpoint[0].id
  index             = google_vertex_ai_index.rag_index[0].id
  deployed_index_id = replace("${local.resource_name_prefix}_deployed_index", "-", "_")
  display_name      = "${local.resource_name_prefix}-deployed-index"

  # Automatic resources configuration
  # For POC, we use automatic scaling with minimal resources
  automatic_resources {
    min_replica_count = 1
    max_replica_count = 2
  }

  # Enable access logging for debugging
  enable_access_logging = true

  depends_on = [
    google_vertex_ai_index.rag_index,
    google_vertex_ai_index_endpoint.rag_endpoint,
  ]
}
