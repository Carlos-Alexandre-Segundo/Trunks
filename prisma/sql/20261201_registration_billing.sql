SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF COL_LENGTH('dbo.plans', 'modality') IS NULL
  ALTER TABLE dbo.plans ADD modality VARCHAR(20) NULL;
IF COL_LENGTH('dbo.user_plans', 'billing_day') IS NULL
  ALTER TABLE dbo.user_plans ADD billing_day TINYINT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'chk_user_plans_billing_day')
  EXEC(N'ALTER TABLE dbo.user_plans ADD CONSTRAINT chk_user_plans_billing_day CHECK (billing_day IS NULL OR billing_day BETWEEN 1 AND 31)');
IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'chk_plans_modality')
  EXEC(N'ALTER TABLE dbo.plans ADD CONSTRAINT chk_plans_modality CHECK (modality IS NULL OR modality IN (''Boxe'', ''Muay thai'', ''MMA''))');
COMMIT TRANSACTION;
