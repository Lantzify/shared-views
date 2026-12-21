import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

// Runs before the demo site starts, so it never has the database open. Each run leaves hundreds of
// tokens and logins that the CMS only prunes after 7 days, and the buildup made the site hang.
const file = new URL('../SharedViews.Web/umbraco/Data/Umbraco.sqlite.db', import.meta.url);

if (existsSync(file)) {
	const db = new DatabaseSync(file);
	// With no umbracoLastSynced row the server cold-boots at the newest instruction instead of replaying deleted ones.
	for (const table of ['umbracoOpenIddictTokens', 'umbracoOpenIddictAuthorizations', 'umbracoUserLogin', 'umbracoCacheInstruction', 'umbracoLastSynced'])
		db.exec(`DELETE FROM ${table}`);
	// A run that died mid language test would otherwise leave a user in another language.
	db.exec(`UPDATE umbracoUser SET userLanguage = 'en-US'`);
	db.close();
}
