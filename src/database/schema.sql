-- Minecraft Staff Recruitment Database Schema

-- Create database
CREATE DATABASE IF NOT EXISTS minecraft_staff_recruitment;
USE minecraft_staff_recruitment;

-- Permission groups table
CREATE TABLE `permission_groups` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(50) NOT NULL UNIQUE,
  `display_name` VARCHAR(100) NOT NULL,
  `can_vote` BOOLEAN DEFAULT FALSE,
  `can_manage_fields` BOOLEAN DEFAULT FALSE,
  `can_view_all_applications` BOOLEAN DEFAULT FALSE,
  `vote_weight` INT DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_name (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default groups
INSERT INTO `permission_groups` (`name`, `display_name`, `can_vote`, `can_manage_fields`, `can_view_all_applications`, `vote_weight`) VALUES
('dev', 'Developer', TRUE, TRUE, TRUE, 5),
('admin', 'Administrator', TRUE, TRUE, TRUE, 3),
('moderator', 'Moderator', TRUE, FALSE, TRUE, 2),
('helper', 'Helper', TRUE, FALSE, TRUE, 1);

-- Users table (staff members who can vote)
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `discord_id` VARCHAR(255) UNIQUE,
  `discord_username` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) UNIQUE NOT NULL,
  `permission_group_id` INT NOT NULL,
  `is_verified` BOOLEAN DEFAULT FALSE,
  `access_token` VARCHAR(255) UNIQUE,
  `token_expires_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`permission_group_id`) REFERENCES `permission_groups`(`id`) ON DELETE RESTRICT,
  INDEX idx_discord_id (`discord_id`),
  INDEX idx_email (`email`),
  INDEX idx_access_token (`access_token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Form fields configuration table (dynamic fields)
CREATE TABLE `form_fields` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `field_name` VARCHAR(100) NOT NULL,
  `field_label` VARCHAR(255) NOT NULL,
  `field_type` ENUM('text', 'email', 'textarea', 'checkbox', 'select', 'radio', 'number') NOT NULL,
  `field_order` INT NOT NULL DEFAULT 0,
  `is_required` BOOLEAN DEFAULT FALSE,
  `placeholder` VARCHAR(255),
  `options` TEXT, -- JSON array for select/radio options
  `validation_rules` TEXT, -- JSON object with validation rules
  `is_active` BOOLEAN DEFAULT TRUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_active_order (`is_active`, `field_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default form fields
INSERT INTO `form_fields` (`field_name`, `field_label`, `field_type`, `field_order`, `is_required`, `placeholder`, `validation_rules`) VALUES
('discord_name', 'Discord Username', 'text', 1, TRUE, 'username#0000', '{"minLength": 2, "maxLength": 100}'),
('minecraft_name', 'Minecraft Username', 'text', 2, TRUE, 'Your in-game name', '{"minLength": 3, "maxLength": 16}'),
('email', 'Email Address', 'email', 3, TRUE, 'your.email@example.com', '{"pattern": "email"}'),
('previous_admin', 'Have you been admin on another server?', 'checkbox', 4, FALSE, NULL, NULL),
('description', 'Tell us about yourself and why you want to join the staff', 'textarea', 5, TRUE, 'Describe your experience and motivation...', '{"minLength": 50, "maxLength": 2000}');

-- Applications table
CREATE TABLE `applications` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `uuid` VARCHAR(36) UNIQUE NOT NULL,
  `status` ENUM('pending', 'approved', 'rejected', 'under_review') DEFAULT 'pending',
  `total_votes` INT DEFAULT 0,
  `approval_votes` INT DEFAULT 0,
  `rejection_votes` INT DEFAULT 0,
  `discord_message_id` VARCHAR(255),
  `submitted_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_uuid (`uuid`),
  INDEX idx_status (`status`),
  INDEX idx_discord_message_id (`discord_message_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Application field values table (stores dynamic form data)
CREATE TABLE `application_field_values` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `application_id` INT NOT NULL,
  `form_field_id` INT NOT NULL,
  `field_value` TEXT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`application_id`) REFERENCES `applications`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`form_field_id`) REFERENCES `form_fields`(`id`) ON DELETE RESTRICT,
  INDEX idx_application_id (`application_id`),
  INDEX idx_form_field_id (`form_field_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Votes table
CREATE TABLE `votes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `application_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `vote_type` ENUM('approve', 'reject') NOT NULL,
  `comment` TEXT,
  `vote_weight` INT DEFAULT 1,
  `voted_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`application_id`) REFERENCES `applications`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  UNIQUE KEY `unique_vote` (`application_id`, `user_id`),
  INDEX idx_application_id (`application_id`),
  INDEX idx_user_id (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Audit log table (track changes)
CREATE TABLE `audit_log` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT,
  `action` VARCHAR(100) NOT NULL,
  `entity_type` VARCHAR(50) NOT NULL,
  `entity_id` INT,
  `changes` TEXT, -- JSON object with before/after values
  `ip_address` VARCHAR(45),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  INDEX idx_user_id (`user_id`),
  INDEX idx_entity (`entity_type`, `entity_id`),
  INDEX idx_created_at (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Vote statistics by group (materialized view for performance)
CREATE TABLE `vote_statistics` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `application_id` INT NOT NULL,
  `permission_group_id` INT NOT NULL,
  `approval_count` INT DEFAULT 0,
  `rejection_count` INT DEFAULT 0,
  `total_count` INT DEFAULT 0,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`application_id`) REFERENCES `applications`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`permission_group_id`) REFERENCES `permission_groups`(`id`) ON DELETE CASCADE,
  UNIQUE KEY `unique_app_group` (`application_id`, `permission_group_id`),
  INDEX idx_application_id (`application_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Triggers to update vote statistics
DELIMITER $$

CREATE TRIGGER after_vote_insert
AFTER INSERT ON votes
FOR EACH ROW
BEGIN
  DECLARE group_id INT;
  
  -- Get the user's permission group
  SELECT permission_group_id INTO group_id FROM users WHERE id = NEW.user_id;
  
  -- Update application total votes
  UPDATE applications 
  SET 
    total_votes = total_votes + NEW.vote_weight,
    approval_votes = approval_votes + IF(NEW.vote_type = 'approve', NEW.vote_weight, 0),
    rejection_votes = rejection_votes + IF(NEW.vote_type = 'reject', NEW.vote_weight, 0)
  WHERE id = NEW.application_id;
  
  -- Update vote statistics by group
  INSERT INTO vote_statistics (application_id, permission_group_id, approval_count, rejection_count, total_count)
  VALUES (
    NEW.application_id, 
    group_id,
    IF(NEW.vote_type = 'approve', 1, 0),
    IF(NEW.vote_type = 'reject', 1, 0),
    1
  )
  ON DUPLICATE KEY UPDATE
    approval_count = approval_count + IF(NEW.vote_type = 'approve', 1, 0),
    rejection_count = rejection_count + IF(NEW.vote_type = 'reject', 1, 0),
    total_count = total_count + 1;
END$$

CREATE TRIGGER after_vote_update
AFTER UPDATE ON votes
FOR EACH ROW
BEGIN
  DECLARE group_id INT;
  
  SELECT permission_group_id INTO group_id FROM users WHERE id = NEW.user_id;
  
  -- Update application total votes
  UPDATE applications 
  SET 
    approval_votes = approval_votes - IF(OLD.vote_type = 'approve', OLD.vote_weight, 0) + IF(NEW.vote_type = 'approve', NEW.vote_weight, 0),
    rejection_votes = rejection_votes - IF(OLD.vote_type = 'reject', OLD.vote_weight, 0) + IF(NEW.vote_type = 'reject', NEW.vote_weight, 0)
  WHERE id = NEW.application_id;
  
  -- Update vote statistics by group
  UPDATE vote_statistics
  SET
    approval_count = approval_count - IF(OLD.vote_type = 'approve', 1, 0) + IF(NEW.vote_type = 'approve', 1, 0),
    rejection_count = rejection_count - IF(OLD.vote_type = 'reject', 1, 0) + IF(NEW.vote_type = 'reject', 1, 0)
  WHERE application_id = NEW.application_id AND permission_group_id = group_id;
END$$

CREATE TRIGGER after_vote_delete
AFTER DELETE ON votes
FOR EACH ROW
BEGIN
  DECLARE group_id INT;
  
  SELECT permission_group_id INTO group_id FROM users WHERE id = OLD.user_id;
  
  -- Update application total votes
  UPDATE applications 
  SET 
    total_votes = total_votes - OLD.vote_weight,
    approval_votes = approval_votes - IF(OLD.vote_type = 'approve', OLD.vote_weight, 0),
    rejection_votes = rejection_votes - IF(OLD.vote_type = 'reject', OLD.vote_weight, 0)
  WHERE id = OLD.application_id;
  
  -- Update vote statistics by group
  UPDATE vote_statistics
  SET
    approval_count = approval_count - IF(OLD.vote_type = 'approve', 1, 0),
    rejection_count = rejection_count - IF(OLD.vote_type = 'reject', 1, 0),
    total_count = total_count - 1
  WHERE application_id = OLD.application_id AND permission_group_id = group_id;
END$$

DELIMITER ;