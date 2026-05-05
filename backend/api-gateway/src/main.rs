use axum::{
    routing::{get, post},
    Router,
    response::IntoResponse,
    Json,
    extract::{State, Query},
};
use serde::Deserialize;
use serde_json::json;
use std::net::SocketAddr;
use std::sync::Arc;
use tower_http::cors::CorsLayer;

use shared_proto::catalog::catalog_service_client::CatalogServiceClient;
use shared_proto::catalog::ListProductsRequest;
use shared_proto::auth::auth_service_client::AuthServiceClient;
use shared_proto::auth::LoginRequest as ProtoLoginRequest;
use shared_proto::user::user_service_client::UserServiceClient;
use shared_proto::user::CreateUserRequest;

#[derive(Clone)]
struct AppState {
    catalog_url: String,
    auth_url: String,
    user_url: String,
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt::init();

    let cors = CorsLayer::permissive();

    let state = AppState {
        catalog_url: "http://127.0.0.1:50053".to_string(),
        auth_url: "http://127.0.0.1:50051".to_string(),
        user_url: "http://127.0.0.1:50052".to_string(),
    };

    let app = Router::new()
        .route("/health", get(health_check))
        .route("/api/products", get(list_products))
        .route("/api/auth/login", post(login))
        .route("/api/auth/register", post(register))
        .layer(cors)
        .with_state(Arc::new(state));

    let addr = SocketAddr::from(([127, 0, 0, 1], 8080));
    tracing::info!("API Gateway listening on {}", addr);

    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}

async fn health_check() -> impl IntoResponse {
    Json(json!({ "status": "ok", "service": "api-gateway" }))
}

#[derive(Deserialize)]
struct ProductQuery {
    q: Option<String>,
}

async fn list_products(
    State(state): State<Arc<AppState>>,
    Query(query): Query<ProductQuery>,
) -> impl IntoResponse {
    match CatalogServiceClient::connect(state.catalog_url.clone()).await {
        Ok(mut client) => {
            let request = tonic::Request::new(ListProductsRequest {
                query: query.q.unwrap_or_default(),
            });

            match client.list_products(request).await {
                Ok(response) => {
                    let products = response.into_inner().products;
                    let result: Vec<_> = products.into_iter().map(|p| {
                        json!({
                            "id": p.id,
                            "name": p.name,
                            "description": p.description,
                            "price": p.price,
                            "stock": p.stock,
                        })
                    }).collect();
                    Json(json!({ "products": result })).into_response()
                },
                Err(e) => {
                    let status = axum::http::StatusCode::INTERNAL_SERVER_ERROR;
                    (status, Json(json!({"error": e.message()}))).into_response()
                }
            }
        },
        Err(_) => {
            let status = axum::http::StatusCode::SERVICE_UNAVAILABLE;
            (status, Json(json!({"error": "Catalog service unavailable"}))).into_response()
        }
    }
}

#[derive(Deserialize)]
struct LoginPayload {
    username: String,
    password: Option<String>,
}

async fn login(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<LoginPayload>,
) -> impl IntoResponse {
    match AuthServiceClient::connect(state.auth_url.clone()).await {
        Ok(mut client) => {
            let request = tonic::Request::new(ProtoLoginRequest {
                username: payload.username,
                password: payload.password.unwrap_or_default(),
            });

            match client.login(request).await {
                Ok(response) => {
                    let token = response.into_inner().token;
                    Json(json!({ "token": token })).into_response()
                },
                Err(e) => {
                    let status = axum::http::StatusCode::UNAUTHORIZED;
                    (status, Json(json!({"error": e.message()}))).into_response()
                }
            }
        },
        Err(_) => {
            let status = axum::http::StatusCode::SERVICE_UNAVAILABLE;
            (status, Json(json!({"error": "Auth service unavailable"}))).into_response()
        }
    }
}

#[derive(Deserialize)]
struct RegisterPayload {
    username: String,
    password: String,
    email: String,
}

async fn register(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<RegisterPayload>,
) -> impl IntoResponse {
    // Step 1: Create user in user-service
    let user_client = UserServiceClient::connect(state.user_url.clone()).await;
    match user_client {
        Ok(mut client) => {
            let create_req = tonic::Request::new(CreateUserRequest {
                username: payload.username.clone(),
                password: payload.password.clone(),
                email: payload.email.clone(),
            });

            match client.create_user(create_req).await {
                Ok(user_resp) => {
                    let profile = user_resp.into_inner();

                    // Step 2: Get a token from auth-service
                    match AuthServiceClient::connect(state.auth_url.clone()).await {
                        Ok(mut auth_client) => {
                            let login_req = tonic::Request::new(ProtoLoginRequest {
                                username: payload.username,
                                password: payload.password,
                            });

                            match auth_client.login(login_req).await {
                                Ok(token_resp) => {
                                    let token = token_resp.into_inner().token;
                                    Json(json!({
                                        "user": {
                                            "id": profile.id,
                                            "username": profile.username,
                                            "email": profile.email,
                                        },
                                        "token": token
                                    })).into_response()
                                },
                                Err(_) => {
                                    // User was created but token generation failed
                                    Json(json!({
                                        "user": {
                                            "id": profile.id,
                                            "username": profile.username,
                                            "email": profile.email,
                                        },
                                        "token": null,
                                        "warning": "User created but token generation failed. Try logging in."
                                    })).into_response()
                                }
                            }
                        },
                        Err(_) => {
                            let status = axum::http::StatusCode::SERVICE_UNAVAILABLE;
                            (status, Json(json!({"error": "Auth service unavailable"}))).into_response()
                        }
                    }
                },
                Err(e) => {
                    let status = axum::http::StatusCode::BAD_REQUEST;
                    (status, Json(json!({"error": e.message()}))).into_response()
                }
            }
        },
        Err(_) => {
            let status = axum::http::StatusCode::SERVICE_UNAVAILABLE;
            (status, Json(json!({"error": "User service unavailable"}))).into_response()
        }
    }
}
