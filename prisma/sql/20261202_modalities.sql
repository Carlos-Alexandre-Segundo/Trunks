SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID(N'dbo.modalities', N'U') IS NULL
    THROW 50001, 'Crie dbo.modalities (id, name) antes de executar a migracao.', 1;
IF COL_LENGTH('dbo.plans', 'modality_id') IS NULL
    THROW 50002, 'Crie plans.modality_id e sua chave estrangeira antes de executar a migracao.', 1;
IF COL_LENGTH('dbo.plans', 'modality') IS NOT NULL
BEGIN
    EXEC sp_executesql N'
        UPDATE p SET modality_id = m.id
        FROM dbo.plans p JOIN dbo.modalities m ON m.name = LTRIM(RTRIM(p.modality))
        WHERE p.modality_id IS NULL;
        IF EXISTS (
            SELECT 1 FROM dbo.plans p LEFT JOIN dbo.modalities m ON m.id = p.modality_id
            WHERE m.id IS NULL OR (p.modality IS NOT NULL AND LTRIM(RTRIM(p.modality)) <> m.name)
        ) THROW 50003, ''Existem planos sem correspondencia. A coluna foi preservada.'', 1;
    ';
    IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID('dbo.plans') AND name = 'chk_plans_modality')
        ALTER TABLE dbo.plans DROP CONSTRAINT chk_plans_modality;
    ALTER TABLE dbo.plans DROP COLUMN modality;
END;
COMMIT TRANSACTION;
