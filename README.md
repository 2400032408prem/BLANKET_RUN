# Blanket Run

During a winter donation drive, two people can leave to collect the same bag. A second donation can arrive while the first is still on the road. Blanket Run coordinates these decisions from a shared record of stock, outstanding requests and confirmed handovers.

## Choose how to enter

- **Try demo** on any role card opens a fresh practice drive with sample stock. Use **Switch role** to move between Asha, Ravi, the college and both shelters. A practice link lets another tab or person with Site access join the same exercise. The link lets them play any practice role. Keep real information out of these drives.
- **Run demo** runs a shorter, guided exercise in a separate drive. It sends two competing claims to the backend, simulates a pickup and a donation, then shows the updated stops. This exercise automates handovers. Use **Try demo** to enter codes yourself.
- **Join as volunteer**, **Register point** and **Register shelter** set up actual member profiles. **Sign in** is at the top right. Each account has one role. Use **Account → Explore practice roles** to leave the dashboard without signing out.

The private Site uses your ChatGPT identity. Complete your profile once if you want your own dashboard. The Site is restricted to its owner, so use the practice roles for a solo presentation. The downloadable app and AWS edition have independent username and password accounts. Their member drive starts empty. It is separate from practice, and from other installations.

## Walk through a real handover in practice

1. Choose **Volunteer → Try demo**. As Asha, use **Claim pickup** on the six blankets at St. Stephen’s College and choose **Confirm pickup claim**. Yamuna requested ten blankets. Six are now reserved, zero have arrived and four still need arranging.
2. Choose **Switch role → St. Stephen’s College**. Note the six-digit pickup code. Only the collection point sees it. Switch back to Asha and open **My runs → Manage run → Verify pickup code**. Enter the code and choose **Mark as picked up**.
3. Open **Manage run** again and note the new delivery code for Yamuna. Switch to **Yamuna Night Shelter**. Choose **Review → Log direct donation**, enter **4** and save. Open **Review** again. The shelter now shows **4 received, 6 in transit, 0 needed**. The drive-wide totals also include a second shelter.
4. Choose **Receive**, enter the delivery code from Asha and select **Confirm received**. Yamuna now shows **10/10 received**. Open **Activity** to see who did what. The other shelter still needs four blankets.
5. For a second exercise, use **Drive details → Start a fresh demo drive**. Repeat with **8** direct donations instead of four. Switch back to Asha, review the route change and choose **Accept updated route**. Two blankets now go to Yamuna and four to Raahat. Use the fresh code for each stop, switching to the corresponding shelter to confirm. The old route cannot be confirmed.

For a live race, open the same practice link in two tabs before either user claims the pickup. Use Asha in one tab and Ravi in the other. Open the same claim in both and submit both. Only one wins. The **Run demo** button performs this race automatically. The active dashboard checks for changes about every five seconds and when the window regains focus.

## Test with three separate accounts

Run the download as described below. Use three independent browser profiles, or sign out between roles with **Account → Sign out**. Normal tabs in one browser profile share the same sign-in. Use fictional information and unique test passwords.

| Account | What to do |
| --- | --- |
| Shelter | Choose **Register shelter**, enter an organisation name and neighbourhood, then post **New request** for ten blankets. |
| Collection point | Choose **Register point**, complete the form and **List pickup** with six blankets. |
| Volunteer | Choose **Join as volunteer** and claim the bag. The pickup appears under **My runs**. |

Retrieve the pickup code from the collection account, enter it as the volunteer and ask the shelter account to confirm using the volunteer’s new delivery code. Sign back in with the same username and password to resume a role. Users can see the shared drive but can only perform actions for their role and assignment. Self-registration does not establish an organisation’s real-world identity.

## Run the included release

Use Node.js 22.17 or later with built-in SQLite. Extract the whole release ZIP. On Windows double-click `aws/start.cmd`, or use this command from the project directory.

```sh
node aws/runtime/local.mjs
```

Open [the local app](http://127.0.0.1:4173/). The server binds to this computer, runs Cedar on every write and saves a SQLite file in the working directory. Use Ctrl+C to stop the server. In a second terminal, run the following test against the local app.

```sh
node aws/check.mjs
```

The test creates separate sample drives. It expects one winner from 12 simultaneous claims, 11 conflicts, rejected cross-volunteer edits, a two-stop split, retry protection, valid receipts, released reservations, a returned surplus, and stale edit rejection.

For the separate account integration test, launch the local server with an unused database. This test creates five synthetic accounts and writes sample inventory, so keep it separate from your own drive. In PowerShell, run the following from the extracted folder.

```powershell
$env:BLANKET_DB = "account-check-$([guid]::NewGuid()).sqlite"
$env:BLANKET_PORT = "4178"
node aws/runtime/local.mjs
```

In a second terminal in the same folder, run `node aws/check-accounts.mjs http://127.0.0.1:4178`. The check covers sign-in and sign-out, permissions, hidden codes, rejected replays, the four-plus-six handover, split deliveries and a partially returned bag. Stop the test server with Ctrl+C.

## Build from source

Use these commands for a fresh source checkout or after editing. The release ZIP includes the generated runtime for immediate use.

```sh
npm ci
cd aws
npm ci
cd ..
node aws/build.mjs
node aws/runtime/local.mjs
```

- `app/Access.tsx` contains onboarding, role selection and sign-in. `app/RouteMap.tsx` shows approximate routes and links to Google Maps.
- `aws/auth.mjs` hashes passwords with salted scrypt and uses random session tokens in HttpOnly cookies. Sessions expire after 12 hours. The AWS endpoint also uses Secure cookies. Localhost uses HTTP.
- `app/page.tsx` contains the React interface, dashboard and handover flows. `app/Drill.tsx` runs the live, isolated walkthrough.
- `app/drive.ts` contains the matching logic and invariants. It gives urgent requests priority, then uses approximate straight-line distances between Delhi neighbourhood centres. It only reserves a bag when every item has a destination.
- Volunteer pickup recommendations put bundles serving urgent requests first, then sort by distance from the volunteer’s neighbourhood to the collection point. Use **Shortest distance** to sort only by pickup distance.
- `app/service.ts` defines Cedar permissions, retries and the shared write operation. `app/client.ts` manages the browser API and the Sites edition’s Cedar check.
- `aws/handler.mjs` runs Cedar and uses the AWS SDK for JavaScript to read and conditionally write DynamoDB. The local server substitutes SQLite for storage. The private Sites edition uses D1 conditional writes, server-side role and ownership checks and Cedar in the browser.

### Why simultaneous claims work

One small drive fits in a single versioned database record. A claim changes the bag owner, assigns items to requests and writes the activity entry together. DynamoDB accepts the replacement only if its current revision still matches the one read. When a race occurs, the losing request reloads the latest state and sees that the bag is already taken. A repeated request with the same operation ID is ignored within the most recent 100 operations.

For each shelter, open demand equals target minus received, reserved and in-transit items. On a change in need, Blanket Run releases affected reservations before diverting collected stock. Unmatched items already being transported stay with the volunteer until a return is recorded. A changed route needs acknowledgment before receipt.

## AWS deployment

The AWS SAM template creates one HTTP API, one Node.js Lambda and an on-demand DynamoDB table. The same Lambda serves the React bundle and API. The template configures API throttling and limits table permissions to reading and conditionally writing drive, account and session records. Practice runs use DynamoDB expiry after 24 hours.

From the extracted project with SAM CLI and an authorized AWS profile configured, use these commands when ready to deploy. The resulting endpoint is publicly accessible and allows self-registration. Use fictional information for public demonstrations. Review the listed resources, service eligibility and billing settings before confirming.

```sh
cd aws
sam validate --template-file template.yaml
sam deploy --template-file template.yaml --stack-name blanket-run-demo --region ap-south-1 --resolve-s3 --capabilities CAPABILITY_IAM --confirm-changeset
```

Open the stack output named **DemoURL**. For a clean test, run `node check.mjs https://YOUR-API-HOST` from the aws directory with the actual URL, omitting its final slash. The optional deletion command `sam delete --stack-name blanket-run-demo --region ap-south-1` removes the demonstration stack and its data.

### Cost and scope

At ordinary hackathon traffic the design should fit a $25 eligible credit. The active page checks for updates every five seconds and pauses when hidden. For example, ten continuously visible tabs for two hours make about 14,400 refreshes. Actual cost depends on region, traffic, record size, data transfer, logs and credit eligibility. Throttling limits request rates and provides no hard billing cap.

Each installation supports one small shared member drive and isolated practice drives. The system keeps the last 60 activities and limits drive size. Locations represent neighbourhood centres. Directions open externally, and the app does not track volunteers by GPS. Before using this with real beneficiaries, add organisation approval, account recovery and operational safeguards such as per-user throttling for handover attempts, retention rules and monitoring. Use fictional information for the hackathon.

## Hackathon write-up

Blanket Run helps winter donation teams decide who should collect each bundle and where every item should go. Its most important decision happens after pickup. If a shelter’s need drops, the volunteer gets an updated split across other open requests. Shelf stock, assigned items and confirmed deliveries stay distinct. The demo lets judges trigger two simultaneous claims, change demand in transit and verify both receipts themselves. The project uses the AWS open-source Cedar policy engine, and includes an AWS Lambda and DynamoDB deployment target.

## Recording outline

| Time | Show | Say |
| --- | --- | --- |
| 0–15 s | The first college pickup and Yamuna’s request | “A college has one bag of six blankets. Two people volunteer. Who should leave home?” |
| 15–40 s | Run demo, then race both claims | “Both claims reach the backend. One reservation wins. The other volunteer knows the pickup is covered.” |
| 40–65 s | Pickup and direct donation | “Eight more blankets just arrived at Yamuna. Sending all six there now would leave another shelter short.” |
| 65–90 s | Two revised stops and final counts | “The volunteer takes two to Yamuna and four to Raahat. Both shelters confirm the handovers.” |
| 90–115 s | Open the permission rules and the tested runtime | “Our Lambda handler checks actions with Cedar and uses a conditional DynamoDB write so two volunteers cannot reserve the same bag.” |
| 115–135 s | Show the actual test result, then the bilingual note | “We tested twelve simultaneous claims. One won. The volunteer can copy the updated handover in Hindi or English.” |

Show the environment you actually run. The local build uses Cedar and SQLite. The Lambda handler was also tested against DynamoDB Local. Only describe an AWS cloud deployment after it is live.

## Credits

The interface uses DM Sans under the SIL Open Font License and Lucide icons under the ISC license. Cedar WebAssembly is provided by the [Cedar project](https://github.com/cedar-policy/cedar) under Apache 2.0. See the bundled licenses and [artwork notes](ARTWORK.md).
