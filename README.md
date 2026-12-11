# openIMIS Frontend grant_management module

Beneficiary grant management for the training programmes (UPG, RMEP, UMEP), on top of
the backend `grant_management` module. Training projects and attendance stay in the
project module (`@openimis/fe-project_social_protection`).

## Contributions

| Contribution key | What it adds |
|---|---|
| `benefitPackage.TabPanel.label` / `.panel` | **Business appraisal** and **Utilisation assessment** tabs on the beneficiary page (individual for UMEP, household for UPG and RMEP). |
| `tasksManagement.tasks` | The plan approval task (source `calcrule_attendance_grant.plan_approval`): a review of the proposed grant against the current one, with the business plan document, and approve or reject with a reason. |

The tabs show only on a training deployment, as the project module reports it through
the ref `projectSocialProtection.isTrainingDeployment` (the backend
`project_social_protection` configuration `project_type` `TRAINING`; without that
module the tabs stay hidden), and only to users with one of the grant rights:

| Right | Lets the user |
|---|---|
| `210001` | Enter grant details, upload the business plan document and submit them for approval. |
| `210002` | Record the utilisation assessment. |
| `210003` | Approve or reject a submitted plan. |

## Business appraisal tab

Enters the grant types the programme allows (`allowed_grant_types` on the benefit
plan), the grant amount, the tranche-one equipment and service amounts, and,
optionally, the business plan document (PDF only, so it can be previewed, up to 25 MB,
uploaded to `/api/grant_management/business-plan-documents/`). The tab and the approval task
open the plan in the fe-core `DocumentViewer` dialog. Submitting creates a plan
approval task with `submitBeneficiaryPlan`; nothing changes on the beneficiary until
the task is decided. A waiting approval is shown with its submitter and date. A
programme with a single grant type (UPG) records no grant details per beneficiary.

Without cash, the equipment and service amounts must add up to the grant amount. So
for a grant of one in-kind type only (Equipment only, or Service only) the tab fills
that amount in from the grant amount and shows it read-only.

## Utilisation assessment tab

Records `utilization_percentage` (UPG, RMEP) or `utilization_confirmed` (UMEP) and a
note with `recordUtilisationAssessment`. The backend dates and signs the assessment
and refuses it until tranche one is paid in full.

## Wording

Labels use the `grantManagement` module keys. Programme-specific wording (for
example "Business investment plan" for UMEP) belongs in the CoreMIS language pack
under the same keys.
