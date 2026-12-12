SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF COL_LENGTH('dbo.plans', 'modality_name') IS NULL
    ALTER TABLE dbo.plans ADD modality_name VARCHAR(20) NULL;
IF COL_LENGTH('dbo.plans', 'modality_id') IS NOT NULL
BEGIN
    EXEC sp_executesql N'
        IF EXISTS (SELECT 1 FROM dbo.plans p LEFT JOIN dbo.modalities m ON p.modality_id=m.id WHERE p.modality_id IS NOT NULL AND m.id IS NULL)
            THROW 50001, ''Existem vinculos invalidos. Migracao cancelada.'', 1;
        IF EXISTS (SELECT 1 FROM dbo.plans p JOIN dbo.modalities m ON p.modality_id=m.id WHERE p.modality_name IS NOT NULL AND p.modality_name <> m.name)
            THROW 50002, ''Os nomes divergem dos vinculos atuais. Migracao cancelada.'', 1;
        UPDATE p SET modality_name=m.name FROM dbo.plans p JOIN dbo.modalities m ON m.id=p.modality_id;
    ';
    ALTER TABLE dbo.plans DROP CONSTRAINT fk_plans_modalities;
    ALTER TABLE dbo.plans DROP COLUMN modality_id;
END;
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID('dbo.plans') AND name='fk_plans_modalities')
    EXEC sp_executesql N'ALTER TABLE dbo.plans WITH CHECK ADD CONSTRAINT fk_plans_modalities FOREIGN KEY(modality_name) REFERENCES dbo.modalities(name);';
COMMIT TRANSACTION;
