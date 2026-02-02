# RAG with Gemini and Google Cloud - Terraform Infrastructure

This Terraform configuration provisions the infrastructure required for a **Retrieval-Augmented Generation (RAG)** proof of concept using **Gemini embeddings** on Google Cloud Platform.

## Architecture Overview

This module creates three vector storage solutions for comparison:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        Google Cloud Project                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                         VPC Network                                  │   │
│  │  ┌─────────────────┐                                                │   │
│  │  │  Subnet         │                                                │   │
│  │  │  10.0.0.0/24    │                                                │   │
│  │  └─────────────────┘                                                │   │
│  │                                                                      │   │
│  │  ┌──────────────────────────────────────────────────────────────┐  │   │
│  │  │         Private Services Access (VPC Peering)                 │  │   │
│  │  └──────────────────────────────────────────────────────────────┘  │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│  ┌───────────────────┐  ┌───────────────────┐  ┌───────────────────────┐  │
│  │   Cloud SQL       │  │   AlloyDB         │  │  Vertex AI            │  │
│  │   PostgreSQL 17   │  │   PostgreSQL 16   │  │  Vector Search        │  │
│  │   + pgvector      │  │   + pgvector      │  │                       │  │
│  │                   │  │                   │  │  ┌─────────────────┐  │  │
│  │   Public IP       │  │   Public IP       │  │  │ Index Endpoint  │  │  │
│  │   Enterprise Ed.  │  │   SSL Required    │  │  │ (Public)        │  │  │
│  └───────────────────┘  └───────────────────┘  │  └─────────────────┘  │  │
│                                                 │  ┌─────────────────┐  │  │
│                                                 │  │ Vector Index    │  │  │
│                                                 │  │ Tree-AH Algo    │  │  │
│                                                 │  │ 3072 dimensions │  │  │
│                                                 │  └─────────────────┘  │  │
│                                                 └───────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Resource Specifications

### Cloud SQL PostgreSQL

| Parameter | Value |
|-----------|-------|
| Edition | Enterprise |
| Region | asia-southeast1 (Singapore) |
| Database Version | PostgreSQL 17 |
| Machine Type | db-custom-1-3840 (1 vCPU, 3.75 GB RAM) |
| Storage | 10 GB SSD (auto-resize enabled) |
| Connectivity | Public IP enabled (configurable), SSL recommended |
| Backup | Manual (disabled for POC) |
| Availability | Single zone |
| Extensions | pgvector enabled |

**Estimated Cost:** ~$0.10/hour (~$73/month)

### AlloyDB PostgreSQL

| Parameter | Value |
|-----------|-------|
| Database Version | PostgreSQL 16 compatible |
| Region | asia-southeast1 |
| Instance Type | c4a-highmem (2 vCPUs, 16 GB RAM) |
| Connectivity | Public IP enabled, SSL required |
| Encryption | Google-managed |
| Storage | Automatically scaling (up to 128 TB) |
| Extensions | pgvector enabled |

**Estimated Cost:** ~$0.19/hour (~$140/month)

### Vertex AI Vector Search

| Parameter | Value |
|-----------|-------|
| Region | asia-southeast1 |
| Dimensions | 3072 (Gemini text-embedding-005) |
| Algorithm | Tree-AH |
| Approximate Neighbors | 10 |
| Shard Size | Medium |
| Distance Measure | Dot Product |
| Update Method | Stream Update |
| Endpoint | Public |

**Estimated Cost:** Variable based on index size and queries

## Prerequisites

1. **Google Cloud Project** with billing enabled
2. **Terraform** >= 1.3.0 installed
3. **Google Cloud SDK** (`gcloud`) installed and configured
4. **IAM Permissions** - The user/service account needs:
   - `roles/compute.networkAdmin` - VPC and firewall management
   - `roles/cloudsql.admin` - Cloud SQL management
   - `roles/alloydb.admin` - AlloyDB management
   - `roles/aiplatform.admin` - Vertex AI management
   - `roles/storage.admin` - GCS bucket management
   - `roles/serviceusage.serviceUsageAdmin` - API enablement

## Quick Start

### 1. Authenticate with Google Cloud

```bash
# Login to Google Cloud
gcloud auth login
gcloud auth application-default login

# Set your project
gcloud config set project YOUR_PROJECT_ID
```

### 2. Configure Terraform Variables

```bash
# Copy the example variables file
cp terraform.tfvars.example terraform.tfvars

# Edit with your values
nano terraform.tfvars
```

**Minimum required configuration in `terraform.tfvars`:**

```hcl
project_id = "your-gcp-project-id"
```

### 3. Initialize and Apply Terraform

```bash
# Initialize Terraform (downloads providers)
terraform init

# Preview the changes
terraform plan

# Apply the configuration (creates resources)
terraform apply
```

### 4. Get Connection Information

```bash
# View all outputs
terraform output

# Get specific sensitive values
terraform output -raw cloudsql_user_password
terraform output -raw alloydb_user_password
```

## Detailed Configuration Options

### Enable/Disable Components

You can selectively enable or disable each component:

```hcl
# Only create Cloud SQL
enable_cloudsql      = true
enable_alloydb       = false
enable_vector_search = false

# Only create AlloyDB and Vector Search
enable_cloudsql      = false
enable_alloydb       = true
enable_vector_search = true
```

### Use Existing VPC

If you have an existing VPC network:

```hcl
create_vpc        = false
existing_vpc_name = "my-existing-vpc"
```

### Customize Cloud SQL

```hcl
cloudsql_database_version  = "POSTGRES_17"  # Or POSTGRES_16, POSTGRES_15, etc.
cloudsql_tier              = "db-custom-2-7680"  # 2 vCPU, 7.5 GB RAM
cloudsql_disk_size         = 50
cloudsql_availability_type = "REGIONAL"  # For HA
cloudsql_enable_public_ip  = true  # Set to false for private IP only
```

### Customize AlloyDB

```hcl
alloydb_database_version = "POSTGRES_16"
alloydb_cpu_count        = 4  # 2, 4, 8, 16, 32, 64, 96, or 128
alloydb_enable_public_ip = false  # Private IP only
alloydb_require_ssl      = true
```

### Customize Vector Search

```hcl
# For Gemini text-embedding-004 (768 dimensions)
vector_search_dimensions = 768

# For Gemini text-embedding-005 (3072 dimensions)
vector_search_dimensions = 3072

# Tuning parameters
vector_search_approximate_neighbors_count  = 20
vector_search_leaf_node_embedding_count    = 500
vector_search_leaf_nodes_to_search_percent = 15
```

## Connecting to the Databases

### Cloud SQL (Public IP)

Cloud SQL has public IP enabled with SSL recommended:

**Option 1: Direct Connection with Public IP**

```bash
# Get connection details
PUBLIC_IP=$(terraform output -raw cloudsql_public_ip)
PASSWORD=$(terraform output -raw cloudsql_user_password)

# Connect with SSL (recommended)
PGPASSWORD=$PASSWORD psql "host=$PUBLIC_IP port=5432 dbname=rag_embeddings user=rag_user sslmode=require"
```

**Option 2: Cloud SQL Auth Proxy (Alternative)**

```bash
# Install the proxy
curl -o cloud-sql-proxy https://storage.googleapis.com/cloud-sql-connectors/cloud-sql-proxy/v2.8.0/cloud-sql-proxy.linux.amd64
chmod +x cloud-sql-proxy

# Get the connection name
CONNECTION_NAME=$(terraform output -raw cloudsql_instance_connection_name)

# Start the proxy
./cloud-sql-proxy $CONNECTION_NAME --port 5432

# Connect with psql (in another terminal)
PGPASSWORD=$(terraform output -raw cloudsql_user_password) psql -h 127.0.0.1 -U rag_user -d rag_embeddings
```

### AlloyDB (Public IP)

AlloyDB has public IP enabled with SSL required:

```bash
# Get connection details
PUBLIC_IP=$(terraform output -raw alloydb_public_ip)
PASSWORD=$(terraform output -raw alloydb_user_password)

# Connect with SSL (required)
PGPASSWORD=$PASSWORD psql "host=$PUBLIC_IP port=5432 dbname=postgres user=postgres sslmode=require"
```

### Vector Search

Use the Vertex AI SDK or REST API:

```python
from google.cloud import aiplatform

# Initialize
aiplatform.init(project="your-project-id", location="asia-southeast1")

# Get the endpoint
endpoint_id = "your-endpoint-id"  # From terraform output
index_endpoint = aiplatform.MatchingEngineIndexEndpoint(endpoint_id)

# Query vectors
response = index_endpoint.find_neighbors(
    deployed_index_id="rag_with_gemini_and_google_cloud_deployed_index",
    queries=[[0.1, 0.2, ...]],  # Your embedding vector
    num_neighbors=10
)
```

## Setting Up pgvector

After the databases are created, enable the pgvector extension:

### Cloud SQL

```sql
-- Connect to the database first
CREATE EXTENSION IF NOT EXISTS vector;

-- Create a table with vector column
CREATE TABLE embeddings (
    id SERIAL PRIMARY KEY,
    content TEXT,
    embedding vector(3072)  -- Match your Gemini embedding dimensions
);

-- Create an index for similarity search
CREATE INDEX ON embeddings USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);
```

### AlloyDB

```sql
-- Enable pgvector
CREATE EXTENSION IF NOT EXISTS vector;

-- Create table with vector column
CREATE TABLE embeddings (
    id SERIAL PRIMARY KEY,
    content TEXT,
    embedding vector(3072)
);

-- AlloyDB supports ScaNN index for better performance
CREATE INDEX ON embeddings USING scann (embedding vector_cosine_ops)
WITH (num_leaves = 100);
```

## Uploading Embeddings to Vector Search

### 1. Prepare Your Data

Create a JSONL file with your embeddings:

```json
{"id": "doc_1", "embedding": [0.1, 0.2, ...], "restricts": [{"namespace": "category", "allow": ["tech"]}]}
{"id": "doc_2", "embedding": [0.3, 0.4, ...], "restricts": [{"namespace": "category", "allow": ["science"]}]}
```

### 2. Upload to GCS

```bash
BUCKET=$(terraform output -raw vector_search_bucket_name)
gsutil cp embeddings.json gs://$BUCKET/contents/embeddings.json
```

### 3. Update the Index

For `BATCH_UPDATE` indexes, trigger a rebuild:

```bash
gcloud ai indexes update INDEX_ID \
  --region=asia-southeast1 \
  --metadata-file=metadata.json
```

For `STREAM_UPDATE` indexes, use the SDK:

```python
from google.cloud import aiplatform

index = aiplatform.MatchingEngineIndex("your-index-id")
index.update_embeddings(
    contents_delta_uri="gs://your-bucket/contents/"
)
```

## Destroying Resources

To clean up all created resources:

```bash
# Review what will be destroyed
terraform plan -destroy

# Destroy all resources
terraform destroy
```

**Warning:** This will permanently delete all data in the databases and vector indexes.

## Troubleshooting

### Common Issues

**1. API not enabled error**

```bash
# Enable required APIs manually
gcloud services enable compute.googleapis.com
gcloud services enable sqladmin.googleapis.com
gcloud services enable alloydb.googleapis.com
gcloud services enable servicenetworking.googleapis.com
gcloud services enable aiplatform.googleapis.com
gcloud services enable storage.googleapis.com
```

**2. Private Services Access failure**

```bash
# Check if the peering connection exists
gcloud services vpc-peerings list --network=VPC_NAME
```

**3. AlloyDB instance creation timeout**

AlloyDB instance creation can take 15-30 minutes. Increase the timeout:

```hcl
resource "google_alloydb_instance" "primary" {
  # ...
  timeouts {
    create = "60m"
  }
}
```

**4. Vector Search index deployment stuck**

Index deployment can take 30+ minutes for the first deployment. Check status:

```bash
gcloud ai index-endpoints describe ENDPOINT_ID --region=asia-southeast1
```

### Useful Commands

```bash
# Check Cloud SQL instance status
gcloud sql instances describe INSTANCE_NAME

# Check AlloyDB cluster status
gcloud alloydb clusters describe CLUSTER_ID --region=asia-southeast1

# List Vector Search indexes
gcloud ai indexes list --region=asia-southeast1

# View Terraform state
terraform state list
terraform state show google_sql_database_instance.postgres[0]
```

## Cost Estimation

| Resource | Hourly Cost | Monthly Cost (730 hrs) |
|----------|-------------|------------------------|
| Cloud SQL (1 vCPU, 3.75GB) | ~$0.10 | ~$73 |
| AlloyDB (2 vCPU, 16GB) | ~$0.19 | ~$140 |
| Vector Search (varies) | ~$0.05-0.50 | ~$37-365 |
| VPC/Networking | ~$0.01 | ~$7 |
| **Total (all enabled)** | ~$0.35-0.80 | ~$257-585 |

*Costs are estimates for asia-southeast1 region. Actual costs may vary.*

## File Structure

```
0-terraform-modules/
├── main.tf                  # Provider configuration and APIs
├── variables.tf             # Input variable definitions
├── networking.tf            # VPC and Private Services Access
├── cloudsql.tf              # Cloud SQL PostgreSQL resources
├── alloydb.tf               # AlloyDB PostgreSQL resources
├── vector-search.tf         # Vertex AI Vector Search resources
├── outputs.tf               # Output values
├── terraform.tfvars.example # Example variables file
└── README.md                # This documentation
```

## References

- [Cloud SQL for PostgreSQL Documentation](https://cloud.google.com/sql/docs/postgres)
- [AlloyDB Documentation](https://cloud.google.com/alloydb/docs)
- [Vertex AI Vector Search Documentation](https://cloud.google.com/vertex-ai/docs/vector-search/overview)
- [Terraform Google Provider](https://registry.terraform.io/providers/hashicorp/google/latest/docs)
- [pgvector Extension](https://github.com/pgvector/pgvector)
- [Gemini Embedding Models](https://cloud.google.com/vertex-ai/generative-ai/docs/embeddings/get-text-embeddings)
