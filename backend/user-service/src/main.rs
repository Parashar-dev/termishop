use shared_proto::user::user_service_server::{UserService, UserServiceServer};
use shared_proto::user::{CreateUserRequest, GetProfileRequest, UserProfile};
use sqlx::postgres::PgPoolOptions;
use sqlx::{FromRow, Pool, Postgres};
use tonic::{transport::Server, Request, Response, Status};
use uuid::Uuid;

#[derive(Debug, FromRow)]
struct UserRow {
    id: String,
    username: String,
    email: String,
}

pub struct MyUserService {
    pool: Pool<Postgres>,
}

#[tonic::async_trait]
impl UserService for MyUserService {
    async fn get_profile(&self, request: Request<GetProfileRequest>) -> Result<Response<UserProfile>, Status> {
        let req = request.into_inner();
        
        let user: Option<UserRow> = sqlx::query_as(
            "SELECT id, username, email FROM users WHERE id = $1"
        )
        .bind(&req.user_id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| Status::internal(e.to_string()))?;

        match user {
            Some(u) => Ok(Response::new(UserProfile {
                id: u.id,
                username: u.username,
                email: u.email,
            })),
            None => Err(Status::not_found("User not found")),
        }
    }

    async fn create_user(&self, request: Request<CreateUserRequest>) -> Result<Response<UserProfile>, Status> {
        let req = request.into_inner();
        let new_id = Uuid::new_v4().to_string();

        sqlx::query(
            "INSERT INTO users (id, username, password_hash, email) VALUES ($1, $2, $3, $4)"
        )
        .bind(&new_id)
        .bind(&req.username)
        .bind(&req.password) // WARNING: Store hash in real app
        .bind(&req.email)
        .execute(&self.pool)
        .await
        .map_err(|e| Status::internal(e.to_string()))?;

        Ok(Response::new(UserProfile {
            id: new_id,
            username: req.username,
            email: req.email,
        }))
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

    // Create table if not exists
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS users (
            id VARCHAR(36) PRIMARY KEY,
            username VARCHAR(255) NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            email VARCHAR(255) NOT NULL
        )"
    )
    .execute(&pool)
    .await?;

    let addr = "127.0.0.1:50052".parse()?;
    let user_service = MyUserService { pool };

    tracing::info!("UserService listening on {}", addr);

    Server::builder()
        .add_service(UserServiceServer::new(user_service))
        .serve(addr)
        .await?;

    Ok(())
}
