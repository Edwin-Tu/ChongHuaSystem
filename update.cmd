firebase login --reauth
firebase deploy --only firestore:rules --dry-run --project learning-check-in-system
firebase deploy --only hosting,firestore:rules --project learning-check-in-system