# =============================================================================
# Networking Configuration
# =============================================================================
# This file creates the VPC network and Private Services Access configuration
# required for Cloud SQL and AlloyDB private IP connections.
# =============================================================================

# -----------------------------------------------------------------------------
# VPC Network
# -----------------------------------------------------------------------------
resource "google_compute_network" "vpc" {
  count = var.create_vpc ? 1 : 0

  name                    = "${local.resource_name_prefix}-vpc"
  auto_create_subnetworks = false
  project                 = var.project_id

  depends_on = [google_project_service.required_apis]
}

# Use existing VPC if not creating a new one
data "google_compute_network" "existing_vpc" {
  count = var.create_vpc ? 0 : 1

  name    = var.existing_vpc_name
  project = var.project_id
}

locals {
  vpc_id   = var.create_vpc ? google_compute_network.vpc[0].id : data.google_compute_network.existing_vpc[0].id
  vpc_name = var.create_vpc ? google_compute_network.vpc[0].name : data.google_compute_network.existing_vpc[0].name
}

# -----------------------------------------------------------------------------
# Subnet for AlloyDB and Cloud SQL Clients
# -----------------------------------------------------------------------------
resource "google_compute_subnetwork" "main_subnet" {
  count = var.create_vpc ? 1 : 0

  name          = "${local.resource_name_prefix}-subnet"
  ip_cidr_range = "10.0.0.0/24"
  region        = var.region
  network       = local.vpc_id
  project       = var.project_id

  private_ip_google_access = true
}

# -----------------------------------------------------------------------------
# Private Services Access - IP Range Allocation
# -----------------------------------------------------------------------------
# This allocates an IP range for Google services (Cloud SQL, AlloyDB) to use
# for private connections within the VPC network.
# -----------------------------------------------------------------------------
resource "google_compute_global_address" "private_ip_range" {
  name          = "${local.resource_name_prefix}-private-ip-range"
  purpose       = "VPC_PEERING"
  address_type  = "INTERNAL"
  prefix_length = 16
  network       = local.vpc_id
  project       = var.project_id

  depends_on = [google_project_service.required_apis]
}

# -----------------------------------------------------------------------------
# Private Services Access - Service Networking Connection
# -----------------------------------------------------------------------------
# This creates the VPC peering connection between your VPC and Google's
# service producer network, enabling private IP access to managed services.
# -----------------------------------------------------------------------------
resource "google_service_networking_connection" "private_vpc_connection" {
  network                 = local.vpc_id
  service                 = "servicenetworking.googleapis.com"
  reserved_peering_ranges = [google_compute_global_address.private_ip_range.name]

  depends_on = [google_project_service.required_apis]
}

# -----------------------------------------------------------------------------
# Firewall Rules
# -----------------------------------------------------------------------------
# Allow internal communication within the VPC
resource "google_compute_firewall" "allow_internal" {
  count = var.create_vpc ? 1 : 0

  name    = "${local.resource_name_prefix}-allow-internal"
  network = local.vpc_name
  project = var.project_id

  allow {
    protocol = "tcp"
    ports    = ["0-65535"]
  }

  allow {
    protocol = "udp"
    ports    = ["0-65535"]
  }

  allow {
    protocol = "icmp"
  }

  source_ranges = ["10.0.0.0/8"]
}

# Allow SSH access (for compute instances that might need to connect to databases)
resource "google_compute_firewall" "allow_ssh" {
  count = var.create_vpc ? 1 : 0

  name    = "${local.resource_name_prefix}-allow-ssh"
  network = local.vpc_name
  project = var.project_id

  allow {
    protocol = "tcp"
    ports    = ["22"]
  }

  source_ranges = ["0.0.0.0/0"]
  target_tags   = ["ssh-enabled"]
}
