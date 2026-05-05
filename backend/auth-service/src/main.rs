use jsonwebtoken::{encode, decode, Header, Validation, EncodingKey, DecodingKey};
use serde::{Deserialize, Serialize};
use shared_proto::auth::auth_service_server::{AuthService, AuthServiceServer};
use shared_proto::auth::{LoginRequest, LoginResponse, ValidateTokenRequest, ValidateTokenResponse};
use tonic::{transport::Server, Request, Response, Status};
use uuid::Uuid;

const SECRET_KEY: &[u8] = b"super_secret_termishop_key_change_me_in_prod";

#[derive(Debug, Serialize, Deserialize)]
struct Claims {
    sub: String,
    exp: usize,
}

#[derive(Default)]
pub struct MyAuthService {}

#[tonic::async_trait]
impl AuthService for MyAuthService {
    async fn login(&self, request: Request<LoginRequest>) -> Result<Response<LoginResponse>, Status> {
        let req = request.into_inner();
        
        // Simple mock authentication
        if req.username.is_empty() || req.password.is_empty() {
            return Err(Status::unauthenticated("Invalid credentials"));
        }

        let user_id = Uuid::new_v4().to_string(); // In a real app, verify in DB
        
        let claims = Claims {
            sub: user_id,
            exp: (chrono::Utc::now() + chrono::Duration::hours(24)).timestamp() as usize,
        };

        let token = encode(
            &Header::default(),
            &claims,
            &EncodingKey::from_secret(SECRET_KEY),
        ).map_err(|_| Status::internal("Failed to create token"))?;

        Ok(Response::new(LoginResponse { token }))
    }

    async fn validate_token(&self, request: Request<ValidateTokenRequest>) -> Result<Response<ValidateTokenResponse>, Status> {
        let req = request.into_inner();
        
        match decode::<Claims>(
            &req.token,
            &DecodingKey::from_secret(SECRET_KEY),
            &Validation::default()
        ) {
            Ok(token_data) => {
                Ok(Response::new(ValidateTokenResponse {
                    valid: true,
                    user_id: token_data.claims.sub,
                }))
            },
            Err(_) => {
                Ok(Response::new(ValidateTokenResponse {
                    valid: false,
                    user_id: String::new(),
                }))
            }
        }
    }
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tracing_subscriber::fmt::init();
    
    let addr = "127.0.0.1:50051".parse()?;
    let auth_service = MyAuthService::default();

    tracing::info!("AuthService listening on {}", addr);

    Server::builder()
        .add_service(AuthServiceServer::new(auth_service))
        .serve(addr)
        .await?;

    Ok(())
}
