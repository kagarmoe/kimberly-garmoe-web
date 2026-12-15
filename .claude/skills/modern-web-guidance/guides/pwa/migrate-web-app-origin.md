# Migrating the Origin of an Installed Web App

Moving an installed web app (PWA) to a new origin usually requires uninstalling and reinstalling it, losing OS-level integration such as taskbar shortcuts and notification permissions. Web App Origin Migration automates the transition with a secure handover between origins.

Migration has two verification steps: the new site claims the old site as predecessor, and the old site authorizes the new site as successor.

### Important Constraints

> [!WARNING]
> **Data and Permissions are NOT migrated.**
 > Migrations move only the **installation** (shortcuts, home screen icons). User data (LocalStorage, IndexedDB, Cookies) and browser permissions (Notifications, Geolocation) belong to the origin and are NOT transferred. Migrate data separately with cross-origin messaging or server-side synchronization.

## Implementation steps

### 1. Verification of "Same-Site" status

MANDATORY: Both origins MUST be **"Same-Site"**, sharing the same **Registrable Domain (eTLD+1)**.

*   **Allowed**: Migrating from `app.example.com` to `new.example.com` (both share `example.com`).
*   **Allowed**: Migrating from `example.com/app1` to `example.com/app2`.
*   **Prohibited**: Migrating from `example.com` to `example.org` (different registrable domains).

### 2. Configure the new application

The new app must declare its predecessor and have an `id`.

In the **new** site's `manifest.json`, add the `migrate_from` field:

```json
{
  "name": "My New App",
  "id": "/demo.html",
  "start_url": "/demo.html",
  "migrate_from": [
    {
      "id": "https://old-app.example.com/"
    }
  ]
}
```

### 3. Authorize the migration on the old origin

The old origin must explicitly authorize migration to prevent origin hijacking. Create a configuration file in `.well-known`.

File location: `https://old-app.example.com/.well-known/web-app-origin-association`

```json
{
  "https://new-app.example.com/demo.html": {
    "allow_migration": true
  }
}
```

### 4. Proactively signal the migration (Optional)

To let the browser discover migration from the old installation without visiting the new site, add `migrate_to` to the **old** site's `manifest.json`, with `id` set to the new app's manifest ID:

```json
{
  "migrate_to": {
    "id": "https://new-app.example.com/demo.html",
    "install_url": "https://new-app.example.com/demo.html"
  }
}
```

### 5. Require users to migrate (Optional)

By default, migration is suggested to users. To require it, set `behavior` to `force` in the **new** app's manifest.

```json
{
  "migrate_from": [
    {
      "id": "https://old-app.example.com/",
      "behavior": "force"
    }
  ]
}
```

**Note**: `behavior: "force"` does not silently delete the old app. The browser shows a dialog requiring the user to **Update** or **Remove** the app.

## Fallbacks & browser support

Browser support for Web app origin migration: Limited availability.
Supported by: Chrome 149 (Jun 2026) and Edge 149 (Jun 2026).
Unsupported in: Firefox and Safari.

### Manual reinstallation prompt

Without automatic migration support, the user stays on the old installation. Implement a UI element (e.g. a notification banner) on the old origin directing the user to the new site.

Settings do not migrate, and the old app does not uninstall automatically.
