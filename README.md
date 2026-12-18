# Blanket Run

During a winter donation drive, two people can leave to collect the same bag. A second donation can arrive while the first is still on the road. Blanket Run coordinates these decisions from a shared record of stock, outstanding requests and confirmed handovers.

## Try it in 90 seconds

Open **Run demo**. The button sends two concurrent claims to the backend using an isolated drive. One volunteer reserves six blankets. After pickup, log eight blankets arriving separately at a shelter that asked for ten. Review the revised route, then confirm the two handovers. Yamuna receives two from the volunteer and eight directly. Raahat receives the other four. Both requests close.

To try the same actions by hand, follow these steps.

1. Use **Drive details** at the bottom of the dashboard to start a fresh example. Duplicate the tab. Use the initials at the top to choose a different volunteer in each tab.
2. Open the first six-blanket pickup in both tabs and confirm it. Only the assigned volunteer can collect or release it. Other tabs refresh in about five seconds.
3. In **My runs**, open **Manage run** and mark it picked up. Open **Shelters**, choose Yamuna and log a direct donation of eight. The sample dashboard starts with 20 already received against a target of 30.
4. Return to **My runs** and review the split. Accept the route and open **Handover note**. Copy the updated stops in English or Hindi.
5. Use **Shelters** to confirm each receipt. Open **Activity** to see who handled each step. For a cancellation test, release a second bag before pickup and check that stock and outstanding demand both recover.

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

- `app/page.tsx` contains the React interface, dashboard and handover flows. `app/Drill.tsx` runs the live, isolated walkthrough.
- `app/drive.ts` contains the matching logic and invariants. It gives urgent requests priority, then uses approximate straight-line distances between Delhi neighbourhood centres. It only reserves a bag when every item has a destination.
- `app/service.ts` defines Cedar permissions, retries and the shared write operation. `app/client.ts` manages the browser API and the Sites edition’s Cedar check.
- `aws/handler.mjs` runs Cedar and uses the AWS SDK for JavaScript to read and conditionally write DynamoDB. The local server substitutes SQLite for storage. The private Sites edition uses D1 conditional writes, server-side role and ownership checks and Cedar in the browser.

### Why simultaneous claims work

One small drive fits in a single versioned database record. A claim changes the bag owner, assigns items to requests and writes the activity entry together. DynamoDB accepts the replacement only if its current revision still matches the one read. When a race occurs, the losing request reloads the latest state and sees that the bag is already taken. A repeated request with the same operation ID is ignored within the most recent 100 operations.

For each shelter, open demand equals target minus received, reserved and in-transit items. On a change in need, Blanket Run releases affected reservations before diverting collected stock. Unmatched items already being transported stay with the volunteer until a return is recorded. A changed route needs acknowledgment before receipt.

## AWS deployment

The AWS SAM template creates one HTTP API, one Node.js Lambda and an on-demand DynamoDB table. The same Lambda serves the React bundle and API. The template configures API throttling and limits table permissions to reading and conditionally writing drive records. Practice runs use DynamoDB expiry after 24 hours.

From the extracted project with SAM CLI and an authorized AWS profile configured, use these commands when ready to deploy. The resulting endpoint is publicly accessible and uses fictional demo profiles.

```sh
cd aws
sam validate --template-file template.yaml
sam deploy --template-file template.yaml --stack-name blanket-run-demo --region ap-south-1 --resolve-s3 --capabilities CAPABILITY_IAM --confirm-changeset
```

Open the stack output named **DemoURL**. For a clean test, run `node check.mjs https://YOUR-API-HOST` from the aws directory with the actual URL, omitting its final slash. The optional deletion command `sam delete --stack-name blanket-run-demo --region ap-south-1` removes the demonstration stack and its data.

### Cost and scope

At ordinary hackathon traffic the design should fit a $25 eligible credit. The active page checks for updates every five seconds and pauses when hidden. For example, ten continuously visible tabs for two hours make about 14,400 refreshes. Actual cost depends on region, traffic, record size, data transfer, logs and credit eligibility. Throttling limits request rates and provides no hard billing cap.

The example represents a single small drive. All names and stock are sample data. Profiles are selectable for demonstrations. They provide no proof of identity. A real deployment needs authenticated identities bound to individual shelters and volunteers. Only use sample data here. The system keeps the latest 60 activities and bounds drive size. Routes are estimated from neighbourhoods, without live GPS or road navigation.

## Hackathon write-up

Blanket Run helps winter donation teams decide who should collect each bundle and where every item should go. Its most important decision happens after pickup. If a shelter’s need drops, the volunteer gets an updated split across other open requests. Shelf stock, assigned items and confirmed deliveries stay distinct. The demo lets judges trigger two simultaneous claims, change demand in transit and verify both receipts themselves. The project uses the AWS open-source Cedar policy engine, and includes an AWS Lambda and DynamoDB deployment target.

## Recording outline

| Time | Show | Say |
| --- | --- | --- |
| 0–15 s | The first college pickup and Yamuna’s request | “A college has one bag of six blankets. Two people volunteer. Who should leave home?” |
| 15–40 s | Run demo, then race both claims | “Both claims reach the backend. One reservation wins. The other volunteer knows the pickup is covered.” |
| 40–65 s | Pickup and direct donation | “Eight more blankets just arrived at Yamuna. Sending all six there now would leave another shelter short.” |
| 65–90 s | Two revised stops and final counts | “The volunteer takes two to Yamuna and four to Raahat. Both shelters confirm the handovers.” |
| 90–115 s | Open the permission rules and the tested runtime | “Cedar checks each action against the role and assignment. Our AWS handler uses a conditional DynamoDB write so two volunteers cannot reserve the same bag.” |
| 115–135 s | Show the actual test result, then the bilingual note | “We tested twelve simultaneous claims. One won. The volunteer can copy the updated handover in Hindi or English.” |

Show the environment you actually run. The local build uses Cedar and SQLite. The Lambda handler was also tested against DynamoDB Local. Only describe an AWS cloud deployment after it is live.

## Credits

The interface uses DM Sans under the SIL Open Font License and Lucide icons under the ISC license. Cedar WebAssembly is provided by the [Cedar project](https://github.com/cedar-policy/cedar) under Apache 2.0. See the bundled licenses and [artwork notes](ARTWORK.md).
