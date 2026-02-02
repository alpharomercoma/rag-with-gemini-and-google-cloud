# RAG with Gemini and Google Cloud

Simple RAG (Retrieval-Augmented Generation) demos using three vector stores.

## Quick Start

```bash
# Install dependencies
pnpm install

# Copy environment template and configure
cp .env.example .env
# Edit .env with your values

# Run demos
pnpm cloudsql       # Cloud SQL + pgvector
pnpm alloydb        # AlloyDB + pgvector
pnpm vector-search  # Vertex AI Vector Search
```

## Architecture

```
Documents → Chunking → Embedding (3072-dim) → Vector Store → Search → LLM → Answer
```

## Vector Stores

| Store | Use Case | Index | User |
|-------|----------|-------|------|
| **Cloud SQL** | Small-medium datasets | HNSW | `rag_user` |
| **AlloyDB** | Large datasets, high performance | ScaNN | `rag_user` |
| **Vector Search** | Billion-scale, managed service | Tree-AH | (IAM) |

## Database Users (Created by Terraform)

| Service | User | Database | Notes |
|---------|------|----------|-------|
| **Cloud SQL** | `rag_user` | `rag_embeddings` | Created by Terraform |
| **AlloyDB** | `rag_user` | `postgres` | Created with alloydbsuperuser role |
| **AlloyDB** | `postgres` | `postgres` | Initial admin user (cluster level) |

## Configuration

Set in `.env`:

```bash
# Required
GEMINI_API_KEY=your-key

# Cloud SQL (public IP with SSL)
CLOUD_SQL_HOST=34.xxx.xxx.xxx
CLOUD_SQL_USER=rag_user
CLOUD_SQL_PASSWORD=your-password

# AlloyDB (public IP with SSL)
ALLOYDB_HOST=34.xxx.xxx.xxx
ALLOYDB_USER=rag_user
ALLOYDB_PASSWORD=your-password

# Vector Search
GCP_PROJECT_ID=your-project
VECTOR_SEARCH_INDEX_ENDPOINT_ID=your-endpoint-id
VECTOR_SEARCH_DEPLOYED_INDEX_ID=your-deployed-index-id
```

## GCP Services Setup

### Get Public IPs

```bash
# CloudSQL public IP
gcloud sql instances describe rag-with-gemini-and-clousql \
  --format="value(ipAddresses[0].ipAddress)"

# AlloyDB public IP
gcloud alloydb instances describe rag-with-gemini-and-google-cloud \
  --cluster=rag-with-gemini-and-google-cloud \
  --region=asia-southeast1 \
  --format="value(publicIpAddress)"
```

### Authorize Your IP (Required for Public Access)

```bash
# Get your current IP
MY_IP=$(curl -s ifconfig.me)

# Authorize for CloudSQL
gcloud sql instances patch rag-with-gemini-and-clousql \
  --authorized-networks="${MY_IP}/32"

# Authorize for AlloyDB
gcloud alloydb instances update rag-with-gemini-and-google-cloud \
  --cluster=rag-with-gemini-and-google-cloud \
  --region=asia-southeast1 \
  --authorized-external-networks="${MY_IP}/32"
```

### Create AlloyDB User (if not using Terraform)

```bash
gcloud alloydb users create rag_user \
  --cluster=rag-with-gemini-and-google-cloud \
  --region=asia-southeast1 \
  --password='YourSecurePassword' \
  --db-roles=alloydbsuperuser
```

## Code Structure

```
lib/
├── types.ts       # Core types
├── gemini.ts      # Embeddings & generation (3072-dim)
├── chunker.ts     # Text chunking
├── pgvector.ts    # PostgreSQL store
├── vector-search.ts # Vertex AI store
└── rag.ts         # RAG pipeline

1-rag/
├── cloudsql.ts    # Cloud SQL demo
├── alloydb.ts     # AlloyDB demo
└── vector-search.ts # Vector Search demo
```

## Notes

- All connections use **SSL/TLS** for security
- Embeddings use **gemini-embedding-001** with 3072 dimensions
- Generation uses **gemini-2.5-flash-lite**
