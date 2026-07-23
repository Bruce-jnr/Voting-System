# College Election Management System

## 1. Project Overview

The College Election Management System is a secure web-based platform that allows eligible students to vote in college elections using their index numbers and personal passwords.

During voter registration, each student’s details will be uploaded into the system. The system will send an SMS to the student’s registered phone number containing:

- A secure password setup link
- A one-time password, also known as an OTP
- Instructions for changing the default password

Students must set their preferred password before the election date.

Once voting begins, students can log in using their:

- Index number
- Password

After a successful login, the system will display the student’s name and provide access to the election ballot.

Each eligible voter can vote only once.

Administrators will be able to:

- Register voters
- Upload voters in bulk
- Create elections
- Create election categories
- Add candidates
- Upload candidate photos
- Set election opening and closing times
- Monitor voter turnout
- View live election statistics
- Close elections
- Publish final results
- Export election reports

---

# 2. Recommended Technology Stack

## Frontend

The frontend can be developed using:

- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- React Router
- Axios or Fetch API

## Backend

The backend can be developed using:

- Node.js
- Express
- TypeScript

## Database

The recommended database is:

- MySQL

## Authentication

Authentication can be handled using:

- Secure HTTP-only cookies
- Short-lived JSON Web Tokens
- Refresh tokens
- Role-based access control

## SMS Integration

SMS messages can be sent using:

- Arkesel

## Candidate Image Storage

Candidate photos can be stored using:

- ./uploads

## Live Statistics

Live election statistics can be implemented using:

- Socket.IO
- WebSockets
- Server-Sent Events
- Periodic API polling

---

# 3. Main User Roles

The system will have at least two main user roles:

1. Student voter
2. Administrator

An optional election officer role may also be created.

---

# 4. Student Voter

Each voter account should contain the following information:

- Index number
- Full name
- Phone number
- Password hash
- Account status
- Password setup status
- Voting eligibility
- Registration date
- Last login date
- Failed login attempts
- Account lock status

The voter will use the index number and password to access the election portal.

---

# 5. Administrator

The administrator will be responsible for managing the election system.

The administrator should be able to:

- Add individual voters
- Upload voters using CSV or Excel files
- Edit voter information
- Disable voter accounts
- Resend password setup SMS messages
- Create elections
- Set election start dates
- Set election closing dates
- Create election categories
- Add candidates
- Upload candidate images
- Edit candidate information
- Remove or withdraw candidates
- Activate elections
- Pause elections
- Close elections
- View live voter turnout
- View live election statistics
- Publish election results
- Export election results
- View system audit logs
- Manage other administrators

---

# 6. Election Officer Role

An optional election officer role can be created.

Election officers may be allowed to:

- View registered voters
- View election turnout
- View election statistics
- Manage candidates
- Assist with voter registration
- Resend SMS messages

Election officers should not automatically receive permission to:

- Delete elections
- Modify submitted votes
- View voter ballot choices
- Create super administrator accounts
- Change system security settings

---

# 7. Voter Registration Process

The administrator should be able to upload an Excel or CSV file containing eligible students.

The file may contain the following columns:

| Index Number     | Full Name   | Phone Number |
| ---------------- | ----------- | ------------ |
| NSCE/PRI/24/0001 | Ama Mensah  | 0240000000   |
| NSCE/PRI/24/0002 | Kofi Asare  | 0550000000   |
| NSCE/PRI/24/0003 | Abena Owusu | 0200000000   |

When the file is uploaded, the system should:

1. Read the file.
2. Validate every record.
3. Check that the index number is present.
4. Check that the phone number is valid.
5. Check that the full name is present.
6. Reject duplicate index numbers.
7. Reject duplicate voter records.
8. Create valid voter accounts.
9. Generate a password setup token.
10. Generate a six-digit OTP.
11. Send an SMS to each voter.
12. Record the SMS delivery status.

---

# 8. Voter Import Validation

The system should validate the uploaded file before saving records.

Possible validation errors include:

- Missing index number
- Missing full name
- Missing phone number
- Invalid phone number
- Duplicate index number
- Duplicate phone number
- Incorrect file format
- Empty file
- Unsupported columns

The system should show an import summary containing:

- Total records uploaded
- Total successful records
- Total rejected records
- Duplicate records
- Invalid phone numbers
- SMS messages sent
- SMS messages that failed

The administrator should be able to download a report showing rejected records and the reasons they were rejected.

---

# 9. SMS Password Setup Process

After a voter is registered, the system should send an SMS to the voter’s registered phone number.

An example SMS message is shown below:

> College Election Portal: Hello Ama Mensah. Use this link to set your voting password: https://vote.college.edu/setup/abc123. Your OTP is 628194. The link will expire on 15 August 2026.

The SMS should contain:

- Student’s name
- Secure password setup link
- Six-digit OTP
- Expiration date or time
- College election portal name

The password setup link and OTP should only be usable once.

---

# 10. Password Setup Flow

The password setup process should follow these steps:

1. The student receives the SMS.
2. The student opens the password setup link.
3. The system displays an OTP verification page.
4. The student enters the OTP.
5. The system verifies the OTP.
6. The student enters a preferred password.
7. The student confirms the preferred password.
8. The system validates the password.
9. The password is securely hashed.
10. The password hash is stored in the database.
11. The setup token is marked as used.
12. The OTP is marked as used.
13. The account is marked as activated.
14. The student receives a success message.

Example success message:

> Your election portal password has been set successfully. You can now log in using your index number and password.

---

# 11. Password Requirements

The preferred password should meet minimum security requirements.

For example, the password should:

- Be at least eight characters long
- Contain at least one uppercase letter
- Contain at least one lowercase letter
- Contain at least one number
- Contain at least one special character

Example password requirements:

```text
Minimum length: 8 characters
At least one uppercase letter
At least one lowercase letter
At least one number
At least one special character
```

Passwords must never be stored as plain text.

Passwords should be hashed using:

- Argon2id
- bcrypt

---

# 12. OTP Requirements

The OTP system should include the following security controls:

- OTP must contain six digits.
- OTP must expire after a specified period.
- OTP must only be used once.
- OTP attempts must be limited.
- OTP must be stored as a hash.
- A new OTP should invalidate the previous OTP.
- Repeated failed attempts should temporarily lock the setup process.

Example settings:

```text
OTP length: 6 digits
OTP expiration: 15 minutes
Maximum attempts: 5
Resend waiting period: 60 seconds
```

---

# 13. Login Process

The login page should request:

- Index number
- Password

Example login form:

```text
Index Number: __________________

Password: ______________________

[ Login ]
```

After the student submits the login form, the system should check:

- Whether the index number exists
- Whether the password is correct
- Whether password setup has been completed
- Whether the account is active
- Whether the account is locked
- Whether the student is eligible for the election
- Whether the election is currently open
- Whether the student has already voted

---

# 14. Displaying the Student’s Name

The student’s name should only be displayed after the index number and password have been verified.

Example:

```text
Welcome, Ama Mensah

Index Number: NSC240001
```

The name should not be displayed immediately after the student enters an index number because this could expose personal information.

---

# 15. Failed Login Protection

The system should protect accounts from repeated login attempts.

Recommended rules:

- Allow a maximum of five failed login attempts.
- Temporarily lock the account after repeated failures.
- Record the IP address and device information.
- Notify the administrator about suspicious login attempts.
- Allow the voter to reset the password through a verified process.

Example:

```text
Maximum failed attempts: 5
Account lock duration: 15 minutes
```

---

# 16. Password Reset

The system should provide a secure password reset process.

The voter should:

1. Enter the index number.
2. Confirm part of the registered phone number.
3. Request a password reset.
4. Receive an OTP and reset link.
5. Verify the OTP.
6. Create a new password.

The system should not reveal whether an index number exists in a way that could expose voter records.

A general response can be used:

> If the information matches an eligible account, password reset instructions will be sent to the registered phone number.

---

# 17. Election Creation

The administrator should be able to create an election.

Each election should contain:

- Election title
- Election description
- Academic year
- Start date
- Start time
- Closing date
- Closing time
- Election status
- Results publication status
- Time zone
- Administrator who created the election
- Date created
- Date updated

Example:

```text
Election Title: 2026 SRC General Election
Start Date: 20 August 2026
Start Time: 8:00 AM
Closing Date: 20 August 2026
Closing Time: 5:00 PM
Time Zone: Africa/Accra
Status: Scheduled
```

---

# 18. Election Statuses

An election may have the following statuses:

```text
DRAFT
SCHEDULED
OPEN
PAUSED
CLOSED
RESULTS_PUBLISHED
CANCELLED
```

## Draft

The election is being prepared and is not available to students.

## Scheduled

The election has been configured and will open automatically at the scheduled time.

## Open

Eligible students can log in and vote.

## Paused

Voting is temporarily suspended.

## Closed

Voting has ended and no more votes can be submitted.

## Results Published

The final election results are available to approved users or the public.

## Cancelled

The election has been cancelled.

---

# 19. Election Categories

The administrator should be able to create election categories.

Examples include:

- President
- Vice President
- General Secretary
- Financial Secretary
- Women’s Commissioner
- Entertainment Secretary
- Organizing Secretary
- Hall Representative
- Departmental Representative

Each category should contain:

- Category name
- Description
- Election ID
- Display order
- Maximum number of selections
- Minimum number of selections
- Whether abstention is allowed
- Category status

Example:

```text
Category Name: President
Maximum Selections: 1
Minimum Selections: 1
Display Order: 1
Abstention Allowed: Yes
```

---

# 20. Candidate Management

The administrator should be able to add candidates under each election category.

Each candidate record may contain:

- Full name
- Candidate photograph
- Candidate ballot number
- Election category
- Programme
- Department
- Level
- Hall of residence
- Manifesto
- Short biography
- Slogan
- Candidate status
- Display order

Example:

```text
Name: Kwame Boateng
Category: President
Ballot Number: 1
Programme: B.Ed. Mathematics
Level: 300
Status: Active
```

---

# 21. Candidate Images

Candidate images should be:

- Clear
- Properly cropped
- Consistent in size
- Stored securely
- Limited to approved file types
- Limited to a safe file size

Allowed formats may include:

```text
JPG
JPEG
PNG
WEBP
```

Recommended image restrictions:

```text
Maximum file size: 2 MB
Recommended dimensions: 600 × 600 pixels
```

The backend should validate the actual file type and not depend only on the file extension.

---

# 22. Candidate Statuses

A candidate may have one of the following statuses:

```text
ACTIVE
INACTIVE
WITHDRAWN
DISQUALIFIED
```

Candidates should generally not be deleted after voting begins.

If a candidate withdraws after voting begins, the system should record:

- Who changed the candidate’s status
- Date and time of the change
- Reason for the change
- Previous status
- New status

---

# 23. Candidate Editing Restrictions

Before the election starts, administrators may:

- Add candidates
- Edit candidate names
- Change candidate photos
- Change ballot positions
- Move candidates between categories
- Remove candidates

After the election starts, the system should lock major candidate changes.

Only controlled actions should remain available, such as:

- Mark candidate as withdrawn
- Mark candidate as disqualified
- Add an official notice

All changes must be recorded in the audit log.

---

# 24. Student Voting Process

The voting process should follow these steps:

1. Student opens the election portal.
2. Student enters the index number.
3. Student enters the password.
4. System authenticates the student.
5. System displays the student’s name.
6. System checks voting eligibility.
7. System checks whether the election is open.
8. System checks whether the student has already voted.
9. System displays the election ballot.
10. Student selects candidates.
11. Student reviews the selections.
12. Student confirms the final ballot.
13. System submits the vote.
14. System marks the student as having voted.
15. System generates a non-identifying receipt code.
16. System displays a success message.
17. Student is logged out or redirected to a completion page.

---

# 25. Ballot Display

The ballot should display:

- Election title
- Election instructions
- Time remaining
- Election categories
- Candidate names
- Candidate photographs
- Candidate ballot numbers
- Candidate programmes
- Candidate manifestos
- Selection controls
- Review button
- Submit button

An example category may appear as follows:

```text
President

[ ] Candidate 1
    Kwame Boateng
    B.Ed. Mathematics
    Ballot Number: 1

[ ] Candidate 2
    Ama Owusu
    B.Ed. English
    Ballot Number: 2
```

---

# 26. Review Ballot Page

Before final submission, the student should be shown a review page.

Example:

```text
Review Your Vote

President:
Ama Owusu

Vice President:
Kofi Mensah

General Secretary:
Abena Boateng
```

The student should be able to:

- Return to the ballot
- Change a selection
- Confirm final submission

---

# 27. Final Vote Confirmation

Before submitting the vote, the system should display a confirmation message.

Example:

> You are about to submit your final vote. After submission, you will not be able to change your selections or vote again.

Buttons:

```text
[ Go Back ]

[ Submit Final Vote ]
```

---

# 28. Vote Completion Message

After successful submission, the system should display:

> Your vote has been submitted successfully. You cannot vote again in this election.

The page may also display:

- Election title
- Date and time submitted
- Non-identifying receipt code
- Logout button

Example:

```text
Receipt Code: ELX-2026-A7B9K2
```

The receipt code should confirm participation without revealing the selected candidates.

---

# 29. One-Person-One-Vote Rule

Each eligible student should be allowed to vote only once in each election.

The system should not depend only on a frontend button or a Boolean value.

The database should enforce the rule using a unique constraint.

Example:

```sql
UNIQUE (election_id, voter_id)
```

This prevents the same voter from receiving multiple completed participation records for the same election.

---

# 30. Vote Submission Transaction

Vote submission should be performed within a single database transaction.

The process should be:

```text
1. Lock the voter participation record.
2. Confirm that the election is open.
3. Confirm that the voter is eligible.
4. Confirm that the voter has not voted.
5. Validate all candidate selections.
6. Create an anonymous ballot.
7. Save the vote selections.
8. Mark the voter participation as completed.
9. Generate a receipt code.
10. Commit the transaction.
```

If any step fails, the entire transaction should be rolled back.

This protects the system against:

- Double-clicking
- Multiple browser tabs
- Repeated API requests
- Network retries
- Direct API manipulation
- Simultaneous vote submissions

---

# 31. Secret Ballot Design

The system should separate voter identity from ballot choices.

The administrator should be able to know:

- Whether a voter participated
- When participation was completed
- Whether the account was eligible

The administrator should not be able to know:

- Which candidate a specific voter selected
- The contents of a specific voter’s ballot

---

# 32. Election Participation Table

The election participation table may store:

- Voter ID
- Election ID
- Eligibility status
- Voting completion status
- Login or check-in time
- Completion time
- Receipt code

Example:

```text
Voter ID: 25
Election ID: 4
Completed: Yes
Completed At: 20 August 2026, 10:30 AM
Receipt Code: ELX-2026-A7B9K2
```

This table should not contain candidate selections.

---

# 33. Anonymous Ballot Table

The anonymous ballot table may store:

- Anonymous ballot ID
- Election ID
- Submission time
- Ballot status

Example:

```text
Anonymous Ballot ID: 9f40d1d8
Election ID: 4
Submitted At: 20 August 2026, 10:30 AM
```

The anonymous ballot should not contain:

- Voter ID
- Index number
- Student name
- Phone number

---

# 34. Vote Selection Table

The vote selection table may store:

- Anonymous ballot ID
- Category ID
- Candidate ID

Example:

```text
Ballot ID: 9f40d1d8
Category ID: 1
Candidate ID: 8
```

The vote selection table should not contain voter identity information.

---

# 35. Election Opening and Closing

The administrator should set:

- Opening date
- Opening time
- Closing date
- Closing time
- Time zone

For a college in Ghana, the recommended time zone is:

```text
Africa/Accra
```

The backend should enforce the election time.

The system should reject voting when:

```text
Current time is before the opening time.
```

The system should also reject voting when:

```text
Current time is equal to or after the closing time.
```

---

# 36. Automatic Election Closing

The system should automatically stop accepting votes when the closing time is reached.

A scheduler may update the election status to `CLOSED`.

However, every vote submission must independently check:

- Election status
- Start time
- Closing time
- Pause status

This prevents votes from being submitted after the election has closed.

---

# 37. Manual Election Controls

Authorized administrators may be allowed to:

- Open an election manually
- Pause an election
- Resume an election
- Close an election immediately
- Extend the closing time
- Cancel an election

Each action should require confirmation.

Example:

> Are you sure you want to close this election? Students will no longer be able to submit votes.

All manual election actions should be recorded in the audit log.

---

# 38. Live Statistics Dashboard

The administrator dashboard should show live election statistics.

Statistics may include:

- Total registered voters
- Total eligible voters
- Voters who completed password setup
- Voters who have not completed password setup
- Total votes cast
- Total voters who have not voted
- Voter turnout percentage
- Votes by candidate
- Votes by category
- Election opening time
- Election closing time
- Time remaining
- SMS delivery statistics
- Failed login attempts
- Recent administrative activities

---

# 39. Voter Turnout Calculation

Voter turnout can be calculated using:

```text
Turnout Percentage =
Number of voters who voted
÷
Total eligible voters
×
100
```

Example:

```text
Eligible voters: 2,000
Votes cast: 1,250
Turnout: 62.5%
```

---

# 40. Live Candidate Results

Candidate vote totals may be updated live for authorized administrators.

However, it is recommended that live candidate results should not be publicly displayed while voting is still ongoing.

Displaying live candidate totals may influence students who have not yet voted.

The public portal may show only:

- Election status
- Time remaining
- Total voter turnout
- Number of votes submitted

Candidate results can be displayed after the administrator publishes the final results.

---

# 41. Results Publication

After the election closes, authorized administrators should be able to:

- Review the results
- Confirm the number of votes
- Review system logs
- Check for duplicate or invalid records
- Approve the results
- Publish the results

The published results should include:

- Election title
- Category
- Candidate name
- Candidate photo
- Number of votes
- Percentage of votes
- Winner
- Total valid votes
- Total abstentions
- Date results were published

---

# 42. Result Calculation

Candidate percentage can be calculated using:

```text
Candidate Percentage =
Candidate Votes
÷
Total Valid Votes in Category
×
100
```

Example:

```text
Candidate: Ama Owusu
Votes: 850
Total valid votes: 1,250
Percentage: 68%
```

---

# 43. Tied Results

The system should clearly identify tied results.

Example:

```text
Candidate A: 500 votes
Candidate B: 500 votes
Result: Tie
```

The system should not automatically choose a winner in the event of a tie unless the college election rules clearly define the procedure.

---

# 44. Election Reports

Administrators should be able to export reports in formats such as:

- PDF
- CSV
- Excel

Reports may include:

- Registered voter list
- Password setup status
- SMS delivery report
- Voter turnout
- Election results
- Candidate results
- Audit logs
- Failed login attempts
- Election activity report

Reports must not expose how individual voters voted.

---

# 45. Suggested Database Structure

## Users Table

```text
users
- id
- index_number
- full_name
- phone_number
- password_hash
- role
- account_status
- password_setup_completed
- failed_login_attempts
- locked_until
- last_login_at
- created_at
- updated_at
```

## Password Setup Tokens Table

```text
password_setup_tokens
- id
- user_id
- token_hash
- otp_hash
- expires_at
- used_at
- attempt_count
- created_at
```

## Elections Table

```text
elections
- id
- title
- description
- academic_year
- start_at
- close_at
- timezone
- status
- results_published_at
- created_by
- created_at
- updated_at
```

## Categories Table

```text
categories
- id
- election_id
- name
- description
- display_order
- minimum_selections
- maximum_selections
- abstention_allowed
- status
- created_at
- updated_at
```

## Candidates Table

```text
candidates
- id
- category_id
- full_name
- photo_url
- ballot_number
- programme
- department
- level
- hall
- biography
- manifesto
- slogan
- status
- display_order
- created_at
- updated_at
```

## Election Participation Table

```text
election_participation
- id
- election_id
- voter_id
- eligible
- completed
- completed_at
- receipt_code
- created_at
- updated_at
```

## Ballots Table

```text
ballots
- id
- election_id
- anonymous_ballot_code
- submitted_at
- status
```

## Vote Selections Table

```text
vote_selections
- id
- ballot_id
- category_id
- candidate_id
- created_at
```

## Administrators Table

```text
administrators
- id
- user_id
- permission_level
- created_at
- updated_at
```

## SMS Logs Table

```text
sms_logs
- id
- user_id
- phone_number
- message_type
- provider
- provider_message_id
- delivery_status
- failure_reason
- sent_at
- delivered_at
```

## Audit Logs Table

```text
audit_logs
- id
- user_id
- action
- entity_type
- entity_id
- ip_address
- user_agent
- details
- created_at
```

---

# 46. Important Database Constraints

The users table should have a unique index number:

```sql
UNIQUE (index_number)
```

The voter participation table should prevent multiple participation records:

```sql
UNIQUE (election_id, voter_id)
```

For categories allowing only one candidate selection:

```sql
UNIQUE (ballot_id, category_id)
```

For categories allowing multiple selections, the following may be used:

```sql
UNIQUE (ballot_id, category_id, candidate_id)
```

The backend must also validate that the number of selected candidates does not exceed the category limit.

---

# 47. Suggested Authentication API Routes

```http
POST /api/auth/verify-setup-otp
POST /api/auth/set-password
POST /api/auth/resend-setup-otp
POST /api/auth/login
POST /api/auth/logout
POST /api/auth/forgot-password
POST /api/auth/reset-password
GET  /api/auth/me
```

---

# 48. Suggested Voter API Routes

```http
GET  /api/voter/elections/current
GET  /api/voter/elections/:electionId
GET  /api/voter/elections/:electionId/ballot
GET  /api/voter/elections/:electionId/status
GET  /api/voter/elections/:electionId/participation
POST /api/voter/elections/:electionId/vote
```

---

# 49. Suggested Admin Voter API Routes

```http
POST   /api/admin/voters
POST   /api/admin/voters/import
GET    /api/admin/voters
GET    /api/admin/voters/:id
PATCH  /api/admin/voters/:id
DELETE /api/admin/voters/:id
POST   /api/admin/voters/:id/resend-setup-sms
POST   /api/admin/voters/resend-pending-sms
GET    /api/admin/voters/export
```

Deleting voters should not be allowed after they have participated in an election. Their accounts may instead be disabled.

---

# 50. Suggested Admin Election API Routes

```http
POST   /api/admin/elections
GET    /api/admin/elections
GET    /api/admin/elections/:id
PATCH  /api/admin/elections/:id
DELETE /api/admin/elections/:id
POST   /api/admin/elections/:id/schedule
POST   /api/admin/elections/:id/open
POST   /api/admin/elections/:id/pause
POST   /api/admin/elections/:id/resume
POST   /api/admin/elections/:id/close
POST   /api/admin/elections/:id/publish-results
```

---

# 51. Suggested Category API Routes

```http
POST   /api/admin/elections/:electionId/categories
GET    /api/admin/elections/:electionId/categories
GET    /api/admin/categories/:id
PATCH  /api/admin/categories/:id
DELETE /api/admin/categories/:id
```

---

# 52. Suggested Candidate API Routes

```http
POST   /api/admin/categories/:categoryId/candidates
GET    /api/admin/categories/:categoryId/candidates
GET    /api/admin/candidates/:id
PATCH  /api/admin/candidates/:id
DELETE /api/admin/candidates/:id
POST   /api/admin/candidates/:id/withdraw
POST   /api/admin/candidates/:id/disqualify
```

---

# 53. Suggested Statistics API Routes

```http
GET /api/admin/elections/:id/statistics
GET /api/admin/elections/:id/turnout
GET /api/admin/elections/:id/results
GET /api/admin/elections/:id/sms-statistics
GET /api/admin/elections/:id/export
```

---

# 54. Suggested Student Pages

```text
/login
/setup-password/:token
/forgot-password
/reset-password/:token
/election
/election/ballot
/election/review
/election/completed
/election/closed
```

---

# 55. Suggested Administrator Pages

```text
/admin/login
/admin/dashboard
/admin/voters
/admin/voters/import
/admin/voters/:id
/admin/elections
/admin/elections/create
/admin/elections/:id
/admin/elections/:id/categories
/admin/elections/:id/candidates
/admin/elections/:id/statistics
/admin/elections/:id/results
/admin/sms-logs
/admin/audit-logs
/admin/administrators
/admin/settings
```

---

# 56. Administrator Dashboard

The administrator dashboard may contain the following cards:

```text
Total Registered Voters
Eligible Voters
Password Setup Completed
Password Setup Pending
Votes Cast
Voters Remaining
Turnout Percentage
Time Remaining
SMS Delivery Rate
```

The dashboard may also include:

- Voter turnout chart
- Voting activity chart
- Candidate statistics
- Recent administrator actions
- Election status
- Start and closing countdown
- SMS delivery summary

---

# 57. Essential Security Requirements

The system should include:

- Secure password hashing
- Hashed OTPs
- Hashed setup tokens
- OTP expiration
- Maximum OTP attempts
- Login rate limiting
- Temporary account locking
- Secure HTTP-only cookies
- Cross-site request forgery protection
- HTTPS
- Role-based authorization
- Server-side election time enforcement
- Strict file upload validation
- Database transactions
- Automated backups
- Audit logging
- Session expiration
- Administrator multi-factor authentication
- SQL injection protection
- Cross-site scripting protection
- Secure response headers
- Input validation
- Request size limits
- API rate limiting

---

# 58. Administrator Multi-Factor Authentication

Administrator accounts should use stronger protection than student accounts.

Administrators should log in using:

- Email address or username
- Password
- Authentication code

The authentication code may be provided through:

- Authenticator application
- SMS
- Email
- Hardware security key

An authenticator application is generally preferred over SMS for administrator accounts.

---

# 59. Information the System Must Never Store in Plain Text

The system must never store the following in plain text:

- Passwords
- OTPs
- Password setup tokens
- Password reset tokens
- Session tokens
- Refresh tokens

Sensitive values should be hashed or encrypted as appropriate.

---

# 60. Actions the System Must Never Allow

The system must never:

- Allow a voter to vote twice
- Allow administrators to edit submitted votes
- Allow administrators to identify a voter’s candidate selections
- Allow votes after the election closes
- Allow votes before the election opens
- Allow unregistered users to vote
- Allow inactive voters to vote
- Trust frontend validation alone
- Store passwords in plain text
- Store OTPs in plain text
- Return password hashes through the API
- Delete audit records without authorization
- Silently change candidate information after voting begins
- Display private phone numbers publicly

---

# 61. Audit Logging

The system should create audit logs for important actions.

Actions that should be logged include:

- Administrator login
- Failed administrator login
- Voter import
- Voter account creation
- Voter account update
- Voter account disabling
- Password setup SMS resend
- Election creation
- Election update
- Election opening
- Election pause
- Election resumption
- Election closing
- Closing time extension
- Category creation
- Candidate creation
- Candidate update
- Candidate withdrawal
- Results publication
- Report export
- Administrator creation
- Permission changes

Each audit log may contain:

- User who performed the action
- Action performed
- Entity affected
- Date and time
- IP address
- Device or browser information
- Previous values
- New values

---

# 62. SMS Delivery Monitoring

The administrator should be able to view SMS delivery information.

SMS statuses may include:

```text
PENDING
SENT
DELIVERED
FAILED
REJECTED
```

The administrator should be able to:

- View failed messages
- Resend failed messages
- Filter by delivery status
- Search by index number
- Search by phone number
- Export SMS reports

---

# 63. System Notifications

The system may send notifications for:

- Password setup
- Password setup success
- Password reset
- Election opening reminder
- Election closing reminder
- Successful vote confirmation
- Election results publication

The successful vote notification should not reveal the selected candidates.

Example:

> Your vote in the 2026 SRC General Election was submitted successfully at 10:30 AM. Receipt: ELX-2026-A7B9K2.

---

# 64. Backup and Recovery

The system should have a backup plan.

Recommended backup practices include:

- Daily database backups
- More frequent backups during election day
- Encrypted backup storage
- Backup copies in a separate location
- Regular restoration testing
- Backup access restrictions
- Documented recovery procedure

The system should be tested to ensure it can recover from:

- Server failure
- Database failure
- Accidental deletion
- Power outage
- Network interruption

---

# 65. Election-Day Reliability

Before the election date, the technical team should perform:

- Full election simulation
- Login testing
- OTP testing
- SMS delivery testing
- Candidate image testing
- Vote submission testing
- Double-vote prevention testing
- Closing time testing
- Load testing
- Backup testing
- Result calculation testing
- Mobile responsiveness testing

---

# 66. Load Testing

The system should be tested with many simultaneous users.

Testing should simulate:

- Hundreds of students logging in
- Hundreds of students viewing ballots
- Many simultaneous vote submissions
- Repeated login attempts
- SMS delivery requests
- Live statistics updates

The system should remain stable and should not allow duplicate votes during heavy traffic.

---

# 67. Mobile Responsiveness

The system should work properly on:

- Smartphones
- Tablets
- Laptops
- Desktop computers

The voting interface should be simple and readable on mobile devices.

Candidate images, names and selection buttons should be large enough for users to select correctly.

---

# 68. Accessibility

The election portal should include accessibility features such as:

- Keyboard navigation
- Clear text labels
- High contrast
- Screen reader support
- Visible focus indicators
- Proper form error messages
- Alternative text for candidate photos
- Responsive font sizes

---

# 69. Recommended Development Phases

## Phase 1: Project Setup

- Create the frontend project.
- Create the backend project.
- Configure TypeScript.
- Configure PostgreSQL.
- Configure environment variables.
- Configure authentication.
- Configure error handling.
- Configure logging.

## Phase 2: Voter Registration

- Create voter database tables.
- Create individual voter registration.
- Create CSV and Excel import.
- Validate uploaded records.
- Create SMS logs.
- Integrate SMS provider.
- Generate setup tokens and OTPs.

## Phase 3: Password Setup and Login

- Create password setup page.
- Create OTP verification.
- Create password validation.
- Create voter login.
- Create session handling.
- Create failed login protection.
- Create password reset.

## Phase 4: Election Management

- Create election records.
- Create start and closing time settings.
- Create election statuses.
- Create automatic opening and closing.
- Create manual election controls.

## Phase 5: Categories and Candidates

- Create categories.
- Create candidate records.
- Upload candidate images.
- Set ballot positions.
- Add candidate biographies and manifestos.
- Lock candidate changes after voting starts.

## Phase 6: Voting

- Create ballot page.
- Create category validation.
- Create ballot review page.
- Create final confirmation.
- Create vote submission transaction.
- Create receipt code.
- Enforce one-person-one-vote.

## Phase 7: Statistics and Results

- Create live turnout statistics.
- Create candidate statistics.
- Create result calculations.
- Create results review.
- Create results publication.
- Create PDF, CSV and Excel exports.

## Phase 8: Security and Testing

- Perform security testing.
- Perform load testing.
- Perform database backup testing.
- Perform election simulation.
- Review audit logs.
- Conduct user acceptance testing.

---

# 70. Environment Variables

The backend may require environment variables such as:

```env
NODE_ENV=production

PORT=5000

DATABASE_URL=postgresql://username:password@localhost:5432/college_election

JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret

COOKIE_SECRET=your_cookie_secret

SMS_PROVIDER=arkesel
SMS_API_KEY=your_sms_api_key
SMS_SENDER_ID=COLLEGE

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

FRONTEND_URL=https://vote.college.edu

ELECTION_TIMEZONE=Africa/Accra
```

Secrets should never be uploaded to GitHub.

---

# 71. Suggested Folder Structure

```text
college-election-system/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── contexts/
│   │   ├── types/
│   │   ├── utils/
│   │   └── routes/
│   │
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── validators/
│   │   ├── models/
│   │   ├── repositories/
│   │   ├── jobs/
│   │   ├── utils/
│   │   ├── config/
│   │   └── types/
│   │
│   ├── uploads/
│   └── package.json
│
├── database/
│   ├── migrations/
│   ├── seeds/
│   └── schema.sql
│
├── documentation/
│   ├── system-requirements.md
│   ├── api-documentation.md
│   └── deployment-guide.md
│
├── .env.example
├── .gitignore
└── README.md
```

---

# 72. Final System Summary

The College Election Management System will provide a secure and organized method for conducting student elections.

The main workflow will be:

```text
Administrator uploads eligible voters
        ↓
System sends SMS setup link and OTP
        ↓
Student verifies OTP
        ↓
Student creates preferred password
        ↓
Election opens at the scheduled time
        ↓
Student logs in using index number and password
        ↓
System displays the student’s name
        ↓
Student selects candidates
        ↓
Student reviews and submits the ballot
        ↓
System records an anonymous ballot
        ↓
Student is marked as having voted
        ↓
Administrator monitors live turnout
        ↓
Election closes automatically
        ↓
Administrator reviews and publishes results
```

The system must ensure:

- Only registered students can vote.
- Each student can vote only once.
- Votes remain secret.
- Election times are enforced by the server.
- Candidate and election changes are audited.
- Administrators cannot edit submitted votes.
- Results are calculated accurately.
- Student information is protected.
- The system remains stable during high voter traffic.
