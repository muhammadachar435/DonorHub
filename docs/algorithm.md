# DonorNexa — Matching, Eligibility & Concurrency Algorithms

---

## 1. Data-Driven Blood Compatibility Map

Implemented in [MatchingService.js](file:///E:/Daxora/DonorNexa/server/src/services/MatchingService.js) (loaded from the 27-row `blood_compatibility` PostgreSQL table at server startup in [server.js](file:///E:/Daxora/DonorNexa/server/src/server.js)):

- **Data Structure**: Two complementary `Map<string, Set<string>>` lookups (`donorToRecipients` and `recipientToDonors`) populated via `setCompatibilityMatrix(pairs)`.
- **Zero Hardcoded Conditionals**: There are no `if/else` or `switch` chains for ABO/Rh blood rules in application code.
- **Public O(1) Methods**:
  - `canDonate(donorGroup, recipientGroup)` -> `boolean`
  - `compatibleDonorGroups(recipientGroup)` -> `string[]`

| Recipient Group | Compatible Donor Blood Groups |
| :--- | :--- |
| **`O-`** | `O-` |
| **`O+`** | `O-`, `O+` |
| **`A-`** | `O-`, `A-` |
| **`A+`** | `O-`, `O+`, `A-`, `A+` |
| **`B-`** | `O-`, `B-` |
| **`B+`** | `O-`, `O+`, `B-`, `B+` |
| **`AB-`** | `O-`, `A-`, `B-`, `AB-` |
| **`AB+`** | `O-`, `O+`, `A-`, `A+`, `B-`, `B+`, `AB-`, `AB+` |

---

## 2. Clinical Eligibility Gate (`v_eligible_donors`)

Candidate discovery queries [v_eligible_donors](file:///E:/Daxora/DonorNexa/sql/schema.sql#L282-L323) joined with recent 24h notification & 7d decline telemetry ([MatchingRepository.js](file:///E:/Daxora/DonorNexa/server/src/repositories/MatchingRepository.js)). A donor is excluded unless **all 5 constraints** hold:

1. **Account Active**: `users.status = 'active'` (pending or blocked accounts excluded).
2. **Self-Reported Readiness**: `donors.is_available = true`.
3. **Clinical Body Weight**: `donors.weight_kg >= 50.00` kg.
4. **Age Bounds**: `EXTRACT(YEAR FROM age(CURRENT_DATE, donors.dob)) BETWEEN 18 AND 60`.
5. **Donation Cooldown**: `last_donation_date IS NULL` OR at least `cool_down_days` (read dynamically from `settings`, default `90` days) have elapsed.

---

## 3. Explainable Suitability Ranking Formula

Each eligible compatible donor is scored in `MatchingService.scoreCandidate(donor, requestContext, weights)` and returned with an itemized `breakdown` (`exactGroupBonus`, `locationBonus`, `recencyScore`, `responseRateScore`, penalties, and human-readable `reasons`):

$$
\text{Score} = \max\Big(0,\; W_{\text{exact}} + W_{\text{loc}} + \frac{\min(\text{daysSinceLast}, 180)}{180} \times W_{\text{rec}} + \frac{\text{responseRate}}{100} \times W_{\text{resp}} - P_{\text{24h}} - P_{\text{decline}}\Big)
$$

### Default Configurable Parameters (`DEFAULT_MATCHING_WEIGHTS` & `settings` table)

| Parameter | `settings` Key | Default Value | Rule |
| :--- | :--- | :---: | :--- |
| Exact Group Bonus ($W_{\text{exact}}$) | `match_weight_exact_group` | **`40`** | `+40` if `donor.blood_group === request.blood_group`, else `0` |
| Same-City Bonus ($W_{\text{loc}}$) | `match_weight_same_city` | **`25`** | `+25` if same `city_id` |
| Nearby Province Bonus ($W_{\text{loc}}$) | `match_weight_nearby_city` | **`10`** | `+10` if `urgency === 'critical'` & different city in same `province`, else `0` |
| Recency Weight ($W_{\text{rec}}$) | `match_weight_recency` | **`20`** | Linear rest reward up to `180` days (first-time donors `last_donation_date = NULL` receive `180/180 * 20 = +20`) |
| Response Rate Weight ($W_{\text{resp}}$) | `match_weight_response_rate` | **`15`** | Scaled by donor historical `response_rate` (`0..100%`) |
| 24h Fatigue Penalty ($P_{\text{24h}}$) | `match_penalty_recent_notification_24h` | **`15`** | `-15` if donor already received a match/notification in the last 24 hours |
| Recent Decline Penalty ($P_{\text{decline}}$) | `match_penalty_recent_decline` | **`10`** | `-10` if donor declined a match in the last 7 days |
| Standard Batch Size (`top_n`) | `top_n` | **`5`** | Local-city eligible compatible donors notified on `normal` / `urgent` requests |
| Critical Batch Size (`critical_top_n`) | `critical_top_n` | **`10`** | Automatically widens search to **all cities** across compatible groups on `critical` requests |

**Deterministic Tie-Breaking (`rankCandidates`)**: Primary sort `score DESC`, secondary tie-breaker `responseRateScore DESC`, tertiary deterministic fallback `donor_id ASC`.

### Worked Example (`Critical` `A-` Request in Karachi, Sindh)

Assume a `critical` hospital requisition for `A-` blood in Karachi (`city_id = 1`, `province = 'Sindh'`):
- Compatible groups from `compatibleDonorGroups('A-')` -> `['O-', 'A-']`.
- Because `urgency = 'critical'`, pool scope expands to `widened_all_cities` with `limit_applied = 10`.

Consider 3 eligible candidates:

| Candidate | Group | Location | Last Donation | `response_rate` | Recent 24h Alert / 7d Decline | Calculation | Total Score |
| :--- | :---: | :--- | :---: | :---: | :---: | :--- | :---: |
| **Donor A** | `A-` | Karachi (Same city) | Never (`180` cap) | `96%` | None / None | `40 + 25 + (180/180)*20 + (96/100)*15 = 40 + 25 + 20 + 14.4` | **`99.40`** |
| **Donor B** | `A-` | Karachi (Same city) | `120` days ago | `90%` | Notified `<24h` (`-15`) | `40 + 25 + (120/180)*20 + (90/100)*15 - 15 = 40 + 25 + 13.33 + 13.5 - 15` | **`76.83`** |
| **Donor C** | `O-` | Hyderabad (Sindh, nearby) | Never (`180` cap) | `100%` | None / None | `0 + 10 + (180/180)*20 + (100/100)*15 = 0 + 10 + 20 + 15` | **`45.00`** |

Result order: **Donor A (`99.40`) > Donor B (`76.83`) > Donor C (`45.00`)**. Fatigue throttling drops Donor B below fresh rested local donors, while Donor C (universal `O-` in the same province) is included via critical pool widening so the hospital receives backup candidates if local `A-` donors cannot respond.

### Escalation When Donors Decline or Time Out (`notifyNextBatch`)

When a donor declines (`DonorService`) or times out after the configured response window (`30` minutes for `critical`, `120` minutes default in [ExpiryJob.js](file:///E:/Daxora/DonorNexa/server/src/jobs/ExpiryJob.js)), `MatchingService.notifyNextBatch()` marks stale `notified` rows as `no_response` and runs `matchAndNotifyRequest()`, which excludes all `donor_id`s already present in `request_matches` (`uq_request_donor`) and notifies the next highest-ranked uncontacted batch.

---

## 4. Concurrency & Locking Strategy (`AllocationService`)

To prevent **over-allocation / race conditions** when multiple donors tap **Accept** simultaneously on the last remaining blood unit, [AllocationService.js](file:///E:/Daxora/DonorNexa/server/src/services/AllocationService.js) wraps every acceptance in `withTransaction` (`BEGIN` / `COMMIT` / `ROLLBACK`) using **pessimistic row-level locks (`SELECT ... FOR UPDATE`)**:

1. **Consistent Lock Acquisition Order (Deadlock Prevention)**:
   - First resolves `requestId` for the target `matchId`.
   - **Lock 1**: Acquires row lock on parent `blood_requests` (`SELECT ... FROM blood_requests WHERE id = $1 FOR UPDATE`). Every service mutating request/match state (`AllocationService` and `HospitalService.recordDonation`) acquires locks in parent -> child order (`blood_requests` -> `request_matches`), eliminating cyclic AB-BA deadlocks.
   - **Lock 2**: Acquires row lock on `request_matches` (`SELECT ... FROM request_matches WHERE id = $1 FOR UPDATE`).
2. **Post-Lock Invariant Validation**:
   - Inside the serialized critical section, verifies: match belongs to authenticated donor (`403` otherwise), `request.units_fulfilled < request.units_needed` and `request.status === 'open'` (`409 'Request already fulfilled'` otherwise), `required_by` is still in the future, and `match.status === 'notified'`.
3. **Atomic State Transition & Closure**:
   - Sets match status to `'accepted'`, increments `units_fulfilled` by `1`, and when `units_fulfilled === units_needed`, transitions request status to `'fulfilled'` and closes any remaining `'notified'` matches as `'no_response'`.
4. **Full Atomic Rollback**:
   - Audit logging (`ACCEPT_MATCH`, `REQUEST_FULFILLED`) and hospital notifications execute on the **same `txClient`**. Any failure mid-transaction triggers `ROLLBACK` in `withTransaction` (`TC-30`), leaving match status, `units_fulfilled`, and notifications untouched.
   - Verified under a 10-way concurrent `Promise.all` stress test for a 3-unit request (`TC-29`): **3 succeed**, **7 receive `409 Conflict`**, zero over-allocation.

### Distributed Cron Mutual Exclusion (`ExpiryJob`)

If multiple backend instances run simultaneously, `ExpiryJob.runOnce()` acquires PostgreSQL's transaction-scoped advisory lock `pg_try_advisory_xact_lock` before expiring requests or escalating matches, returning early cleanly if another worker holds the lock (`TC-31`).
