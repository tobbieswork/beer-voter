#!/usr/bin/env bash
# Deploy BeerVote lên Cloud Run.
#   ./scripts/deploy-cloudrun.sh          # build + deploy
#   ./scripts/deploy-cloudrun.sh --setup  # chạy 1 lần: bật API, tạo repo image, cấp quyền
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-beer-vote-82320}"
REGION="${REGION:-us-central1}"
SERVICE="${SERVICE:-beer-voter}"
REPO="beer-voter"

cd "$(dirname "$0")/.."

if [[ "${1:-}" == "--setup" ]]; then
  PROJECT_NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')"
  COMPUTE_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
  BUILD_SA="${PROJECT_NUMBER}@cloudbuild.gserviceaccount.com"

  gcloud services enable run.googleapis.com cloudbuild.googleapis.com \
    artifactregistry.googleapis.com secretmanager.googleapis.com --project "$PROJECT_ID"

  gcloud artifacts repositories describe "$REPO" --location "$REGION" --project "$PROJECT_ID" \
    >/dev/null 2>&1 || gcloud artifacts repositories create "$REPO" \
    --repository-format docker --location "$REGION" --project "$PROJECT_ID"

  # Xoá image cũ, chỉ giữ 3 bản gần nhất để không tốn phí lưu trữ
  gcloud artifacts repositories set-cleanup-policies "$REPO" --location "$REGION" \
    --project "$PROJECT_ID" --policy=scripts/artifact-cleanup-policy.json --no-dry-run

  # Cloud Build có thể chạy bằng một trong hai service account, nên cấp cho cả hai
  for SA in "$COMPUTE_SA" "$BUILD_SA"; do
    for ROLE in roles/run.admin roles/iam.serviceAccountUser roles/artifactregistry.writer \
      roles/secretmanager.secretAccessor roles/logging.logWriter; do
      # Project mới có thể không có service account Cloud Build kiểu cũ: bỏ qua nếu không tồn tại
      gcloud projects add-iam-policy-binding "$PROJECT_ID" --member "serviceAccount:$SA" \
        --role "$ROLE" --condition None --quiet >/dev/null 2>&1 ||
        echo "Bỏ qua $ROLE cho $SA (service account không tồn tại?)"
    done
  done
  echo "Setup xong."
  exit 0
fi

gcloud builds submit --config cloudbuild.yaml --project "$PROJECT_ID" --region "$REGION" \
  --substitutions "_REGION=$REGION,_SERVICE=$SERVICE"

gcloud run services describe "$SERVICE" --region "$REGION" --project "$PROJECT_ID" \
  --format='value(status.url)'
