# malerladen

Ein kleines Projekt mit Angular-Frontend, Node.js-Backend und Supabase-Datenbank.

## Supabase einrichten

Das Node.js-Backend wurde durch die Supabase Edge Function `products` in `supabase/functions/products` ersetzt. Sie übernimmt authentifizierte Produktabfragen, Änderungen und Upload/Löschen von Produktbildern im öffentlichen Storage-Bucket `malerimages`. Die Anmeldung läuft direkt über Supabase Auth. Datenbankschema und Bucket sind als SQL-Migrationen unter `supabase/migrations` versioniert.

Für lokale Entwicklung werden die Supabase CLI und Docker benötigt:

```sh
supabase start
supabase db reset
supabase functions serve products
```

In `frontend/src/environments/environment.ts` für den lokalen Stack `supabaseUrl` auf `http://127.0.0.1:54321`, `apiUrl` auf `http://127.0.0.1:54321/functions/v1` und `supabasePublishableKey` auf den lokalen `anon key` aus `supabase status` setzen.

Für die gehostete Instanz zuerst `supabase link --project-ref <project-ref>` und dann `supabase db push` ausführen. Die Function anschließend mit `supabase functions deploy products` bereitstellen. Supabase stellt der Function URL und API-Schlüssel zur Laufzeit bereit; der Secret Key gehört nicht ins Frontend.

Die Anmeldung läuft über Supabase Auth mit E-Mail-Adresse und Passwort. Lege Benutzer im Supabase-Dashboard unter **Authentication → Users** an. Beim Erstellen eines Auth-Benutzers wird automatisch ein Eintrag in `public.users` erzeugt. Frühere Passwörter aus `public.users.password_hash` können nicht übernommen werden; die Migration entfernt diese Hashes. Ein bestehender Account muss daher in Supabase Auth neu angelegt werden. Falls der Benutzer Adminrechte braucht, setze die Rolle nach dem Anlegen im SQL Editor:

```sql
update public.users
set role = 'admin'
where auth_user_id = (
  select id from auth.users where email = 'admin@example.com'
);
```

Die Startseite `/` zeigt den öffentlichen Produktkatalog ohne Anmeldung. Die Verwaltung liegt unter `/admin/login` und `/admin/products`. Die Edge Function `products` erlaubt das öffentliche Lesen der Produktliste; Änderungen erfordern weiterhin einen gültigen Supabase-Login.

## Frontend-Konfiguration

`frontend/src/environments/environment.ts` enthält die Supabase-Projekt-URL und den öffentlichen Publishable Key. Die Function-URL wird daraus als `/functions/v1` gebildet. Für lokale Entwicklung müssen Projekt-URL und Key zu `supabase start` passen; für das gehostete Projekt die URL und den Publishable Key aus dem Supabase-Dashboard verwenden. Diese Werte sind öffentlich und dürfen keine Secret Keys enthalten. Die URL `https://<project-ref>.storage.supabase.co/storage/v1/s3` ist ein S3-kompatibler Storage-Endpunkt und wird von der Function nicht benötigt; Bilder werden mit dem Supabase Storage SDK im Bucket `malerimages` verwaltet.
