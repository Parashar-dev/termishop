use shared_proto::catalog::catalog_service_server::{CatalogService, CatalogServiceServer};
use shared_proto::catalog::{GetProductRequest, ListProductsRequest, ListProductsResponse, Product};
use sqlx::postgres::PgPoolOptions;
use sqlx::{FromRow, Pool, Postgres};
use tonic::{transport::Server, Request, Response, Status};

#[derive(Debug, FromRow)]
struct ProductRow {
    id: String,
    name: String,
    description: String,
    price: f64,
    stock: i32,
}

impl From<ProductRow> for Product {
    fn from(r: ProductRow) -> Self {
        Product {
            id: r.id,
            name: r.name,
            description: r.description,
            price: r.price,
            stock: r.stock,
        }
    }
}

pub struct MyCatalogService {
    pool: Pool<Postgres>,
}

#[tonic::async_trait]
impl CatalogService for MyCatalogService {
    async fn list_products(&self, request: Request<ListProductsRequest>) -> Result<Response<ListProductsResponse>, Status> {
        let req = request.into_inner();
        
        let records: Vec<ProductRow> = if req.query.is_empty() {
            sqlx::query_as("SELECT id, name, description, price, stock FROM products LIMIT 50")
                .fetch_all(&self.pool)
                .await
                .map_err(|e| Status::internal(e.to_string()))?
        } else {
            let search = format!("%{}%", req.query);
            sqlx::query_as("SELECT id, name, description, price, stock FROM products WHERE name ILIKE $1 LIMIT 50")
                .bind(&search)
                .fetch_all(&self.pool)
                .await
                .map_err(|e| Status::internal(e.to_string()))?
        };

        let products = records.into_iter().map(Product::from).collect();
        Ok(Response::new(ListProductsResponse { products }))
    }

    async fn get_product(&self, request: Request<GetProductRequest>) -> Result<Response<Product>, Status> {
        let req = request.into_inner();
        
        let record: Option<ProductRow> = sqlx::query_as(
            "SELECT id, name, description, price, stock FROM products WHERE id = $1"
        )
        .bind(&req.id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| Status::internal(e.to_string()))?;

        match record {
            Some(r) => Ok(Response::new(Product::from(r))),
            None => Err(Status::not_found("Product not found")),
        }
    }
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tracing_subscriber::fmt::init();

    let database_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://termishop_user:termishop_password@localhost:5432/termishop_db".to_string());

    let pool = PgPoolOptions::new()
        .max_connections(5)
        .connect(&database_url)
        .await?;

    // Create table if not exists and seed it
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS products (
            id VARCHAR(36) PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            price DOUBLE PRECISION NOT NULL,
            stock INT NOT NULL
        )"
    )
    .execute(&pool)
    .await?;

    // Very simple seed mechanism
    let count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM products")
        .fetch_one(&pool)
        .await?;
        
    if count.0 == 0 {
        sqlx::query(
            "INSERT INTO products (id, name, description, price, stock) VALUES 
            ('p1', 'Mechanical Keyboard', 'Clicky switches, 80% layout', 120.0, 50),
            ('p2', 'Hacker Hoodie', 'Black hoodie with green text', 50.0, 100),
            ('p3', 'CRTs Monitor', 'Heavy but aesthetic', 250.0, 5)"
        )
        .execute(&pool)
        .await?;
    }

    let addr = "127.0.0.1:50053".parse()?;
    let catalog_service = MyCatalogService { pool };

    tracing::info!("CatalogService listening on {}", addr);

    Server::builder()
        .add_service(CatalogServiceServer::new(catalog_service))
        .serve(addr)
        .await?;

    Ok(())
}
