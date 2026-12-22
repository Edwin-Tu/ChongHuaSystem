// A public query only asks for the documents needed by the selected view.
// Check-in statistics and reflections share the same Firestore collection.
export async function readRangeHistory(mode, readCheckins, readBonuses) {
  const checkinsOnly = mode === 'checkins' || mode === 'reflections';
  const bonusesOnly = mode === 'scores';
  return Promise.all([
    bonusesOnly ? null : readCheckins(),
    checkinsOnly ? null : readBonuses(),
  ]);
}
