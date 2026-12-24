# People admin

`/admin/people` is where the site's owner looks after accounts: find a grown-up, a child, a
family or a classroom, take somebody out of a group or put them back, and delete what should go.
It sits beside the usage dashboard (`/admin/usage`, [analytics.md](../analytics.md)); `/admin`
opens the dashboard, and the **Admin** panel on `/account` links to both.

## Who may use it

`src/worker/admin/admin-access.ts` decides for every `/api/admin/*` path: a grown-up signed in
through Better Auth whose user id is in the `ADMIN_USER_IDS` Worker secret. Anyone else gets the
`404` of an unknown path. Changes also need the app's own `Origin`, as in the accounts API.
Answers are `private, no-store`, and the pages carry `noindex`.

It shows what tells people and groups apart, and nothing more: names, emails, usernames, who is
where, when a child last played and how many rounds and devices they have. Never saves, patterns,
ages or tokens. The privacy notice says so (`pages/privacy/privacy-text.ts`); change them together.

## Endpoints

All under `/api/admin/people` (`src/worker/admin/admin-people.ts`, SQL in `people-db.ts`, shapes in
`src/app/core/accounts/admin-people.ts`).

| Method and path                    | What it does                                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `GET ?q=&limit=`                   | Groups, grown-ups, children, and children in no group (`loose`): `{ total, items }` each. `limit` 1–500, default 50 |
| `GET /groups/:id`                  | Its grown-ups and children; `onlyHere` marks a child who would be deleted with it                                   |
| `DELETE /groups/:id`               | Deletes it, with the children in no other group                                                                     |
| `PUT /groups/:id/kids/:id`         | Puts a child in                                                                                                     |
| `DELETE /groups/:id/kids/:id`      | Takes a child out of this group only. Never deletes them, even when no group is left                                |
| `PUT /groups/:id/grown-ups/:id`    | Puts a grown-up in as co-owner                                                                                      |
| `DELETE /groups/:id/grown-ups/:id` | Takes a grown-up out; 409 `last_grown_up` when nobody else runs it                                                  |
| `GET`, `DELETE /grown-ups/:id`     | An account, and deleting it as `DELETE /api/account` does; 409 `admin_account` for an admin                         |
| `GET`, `DELETE /kids/:id`          | A child, and deleting them with all their data                                                                      |

Taking a grown-up out hands ownership to the longest-standing co-owner if they owned the group,
deletes the group's open invites and revokes the classroom devices they set up, so they can't come
back in. Player tokens don't record who made them, so a device where a child is already signed in
stays signed in; the page says so before the change.

## The pages

`src/app/pages/admin/people-*.ts`, in English like the dashboard. Every change goes through
`admin-ask.ts`: it asks first (with a box to tick for a deletion), makes the change and reports it.
The search text is kept in memory (`people-search.ts`), never in the address, so no name or email
ends up in the browser's history or the statistics.
