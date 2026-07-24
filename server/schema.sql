SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  index_number VARCHAR(64) NOT NULL,
  full_name VARCHAR(160) NOT NULL,
  phone_number VARCHAR(24) NOT NULL,
  email VARCHAR(190) NULL,
  password_hash VARCHAR(255) NULL,
  role ENUM('VOTER','OFFICER','ADMIN','SUPER_ADMIN') NOT NULL DEFAULT 'VOTER',
  account_status ENUM('PENDING','ACTIVE','DISABLED') NOT NULL DEFAULT 'PENDING',
  password_setup_completed BOOLEAN NOT NULL DEFAULT FALSE,
  failed_login_attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_index_number (index_number),
  UNIQUE KEY uq_users_phone_number (phone_number),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS password_tokens (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  purpose ENUM('SETUP','RESET') NOT NULL,
  token_hash CHAR(64) NOT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  attempt_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_password_token_hash (token_hash),
  CONSTRAINT fk_password_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS elections (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(190) NOT NULL,
  description TEXT NULL,
  academic_year VARCHAR(32) NOT NULL,
  start_at DATETIME NOT NULL,
  close_at DATETIME NOT NULL,
  timezone VARCHAR(64) NOT NULL DEFAULT 'Africa/Accra',
  status ENUM('DRAFT','SCHEDULED','OPEN','PAUSED','CLOSED','RESULTS_PUBLISHED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  results_published_at DATETIME NULL,
  created_by BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_election_window CHECK (close_at > start_at),
  CONSTRAINT fk_elections_creator FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  election_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(500) NULL,
  display_order INT UNSIGNED NOT NULL DEFAULT 0,
  minimum_selections TINYINT UNSIGNED NOT NULL DEFAULT 1,
  maximum_selections TINYINT UNSIGNED NOT NULL DEFAULT 1,
  abstention_allowed BOOLEAN NOT NULL DEFAULT TRUE,
  status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_category_name (election_id, name),
  CONSTRAINT chk_category_selections CHECK (maximum_selections >= minimum_selections),
  CONSTRAINT fk_categories_election FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS candidates (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id BIGINT UNSIGNED NOT NULL,
  full_name VARCHAR(160) NOT NULL,
  photo_url VARCHAR(500) NULL,
  ballot_number INT UNSIGNED NOT NULL,
  programme VARCHAR(190) NULL,
  department VARCHAR(190) NULL,
  level VARCHAR(64) NULL,
  hall VARCHAR(120) NULL,
  biography TEXT NULL,
  manifesto TEXT NULL,
  slogan VARCHAR(255) NULL,
  status ENUM('ACTIVE','INACTIVE','WITHDRAWN','DISQUALIFIED') NOT NULL DEFAULT 'ACTIVE',
  display_order INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_candidate_ballot_number (category_id, ballot_number),
  CONSTRAINT fk_candidates_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS election_participation (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  election_id BIGINT UNSIGNED NOT NULL,
  voter_id BIGINT UNSIGNED NOT NULL,
  eligible BOOLEAN NOT NULL DEFAULT TRUE,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  checked_in_at DATETIME NULL,
  completed_at DATETIME NULL,
  receipt_code VARCHAR(40) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_election_voter (election_id, voter_id),
  UNIQUE KEY uq_participation_receipt (receipt_code),
  CONSTRAINT fk_participation_election FOREIGN KEY (election_id) REFERENCES elections(id),
  CONSTRAINT fk_participation_voter FOREIGN KEY (voter_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ballots (
  id CHAR(36) PRIMARY KEY,
  election_id BIGINT UNSIGNED NOT NULL,
  anonymous_ballot_code CHAR(36) NOT NULL,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('VALID','VOID') NOT NULL DEFAULT 'VALID',
  UNIQUE KEY uq_anonymous_ballot_code (anonymous_ballot_code),
  INDEX ix_ballots_election (election_id),
  CONSTRAINT fk_ballots_election FOREIGN KEY (election_id) REFERENCES elections(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS vote_selections (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ballot_id CHAR(36) NOT NULL,
  category_id BIGINT UNSIGNED NOT NULL,
  candidate_id BIGINT UNSIGNED NULL,
  abstained BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_ballot_category_candidate (ballot_id, category_id, candidate_id),
  CONSTRAINT chk_vote_choice CHECK ((candidate_id IS NOT NULL AND abstained = FALSE) OR (candidate_id IS NULL AND abstained = TRUE)),
  CONSTRAINT fk_selections_ballot FOREIGN KEY (ballot_id) REFERENCES ballots(id),
  CONSTRAINT fk_selections_category FOREIGN KEY (category_id) REFERENCES categories(id),
  CONSTRAINT fk_selections_candidate FOREIGN KEY (candidate_id) REFERENCES candidates(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sms_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  phone_number VARCHAR(24) NOT NULL,
  message_type ENUM('PASSWORD_SETUP','PASSWORD_RESET','VOTE_CONFIRMATION','ELECTION_NOTICE') NOT NULL,
  provider VARCHAR(32) NOT NULL DEFAULT 'ARKESEL',
  provider_message_id VARCHAR(190) NULL,
  delivery_status ENUM('PENDING','SENT','DELIVERED','FAILED','REJECTED') NOT NULL DEFAULT 'PENDING',
  failure_reason VARCHAR(500) NULL,
  sent_at DATETIME NULL,
  delivered_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX ix_sms_status (delivery_status),
  CONSTRAINT fk_sms_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(80) NULL,
  entity_id VARCHAR(80) NULL,
  ip_address VARCHAR(64) NULL,
  user_agent VARCHAR(500) NULL,
  details JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX ix_audit_created (created_at),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS voters (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  election_id BIGINT UNSIGNED NOT NULL,
  index_number VARCHAR(64) NOT NULL,
  voter_key_hash CHAR(64) NOT NULL,
  voter_key_hint VARCHAR(12) NOT NULL,
  full_name VARCHAR(160) NOT NULL,
  phone_number VARCHAR(24) NOT NULL,
  email VARCHAR(190) NULL,
  password_hash VARCHAR(255) NULL,
  account_status ENUM('PENDING','ACTIVE','DISABLED') NOT NULL DEFAULT 'PENDING',
  password_setup_completed BOOLEAN NOT NULL DEFAULT FALSE,
  failed_login_attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_election_index (election_id,index_number),
  UNIQUE KEY uq_voter_key_hash (voter_key_hash),
  CONSTRAINT fk_voters_election FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS voter_password_tokens (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  voter_id BIGINT UNSIGNED NOT NULL,
  purpose ENUM('SETUP','RESET') NOT NULL,
  token_hash CHAR(64) NOT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  attempt_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_voter_token_hash (token_hash),
  CONSTRAINT fk_voter_tokens_voter FOREIGN KEY (voter_id) REFERENCES voters(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS voter_participation (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  voter_id BIGINT UNSIGNED NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at DATETIME NULL,
  receipt_code VARCHAR(40) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_scoped_voter (voter_id),
  UNIQUE KEY uq_scoped_receipt (receipt_code),
  CONSTRAINT fk_scoped_participation_voter FOREIGN KEY (voter_id) REFERENCES voters(id) ON DELETE CASCADE
) ENGINE=InnoDB;
