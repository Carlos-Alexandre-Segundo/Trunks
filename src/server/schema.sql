IF OBJECT_ID(N'dbo.site_plans', N'U') IS NULL
BEGIN
CREATE TABLE dbo.site_plans (
id nvarchar(50) NOT NULL PRIMARY KEY, modality nvarchar(50) NOT NULL,
 format nvarchar(50) NOT NULL, title nvarchar(80) NOT NULL, schedule nvarchar(300) NOT NULL,
 frequency nvarchar(100) NOT NULL, price_cents int NULL CHECK(price_cents >= 0),
 billing nvarchar(50) NOT NULL, location nvarchar(200) NOT NULL, active int NOT NULL DEFAULT 1
);
END;
--> statement-breakpoint
IF OBJECT_ID(N'dbo.site_inquiries', N'U') IS NULL
BEGIN
CREATE TABLE dbo.site_inquiries (
id nvarchar(50) NOT NULL PRIMARY KEY, name nvarchar(100) NOT NULL,
 contact nvarchar(150) NOT NULL, modality nvarchar(50) NOT NULL, format nvarchar(50) NOT NULL,
 plan_id nvarchar(50) NULL, plan_title nvarchar(80) NOT NULL, preferred_schedule nvarchar(300) NOT NULL,
 goal nvarchar(500) NOT NULL, created_at nvarchar(30) NOT NULL,
 status nvarchar(30) NOT NULL DEFAULT N'Novo', user_id nvarchar(100) NOT NULL
);
END;
--> statement-breakpoint
IF OBJECT_ID(N'dbo.site_fight_videos', N'U') IS NULL
BEGIN
CREATE TABLE dbo.site_fight_videos (
fight_id nvarchar(50) NOT NULL PRIMARY KEY, url nvarchar(200) NOT NULL
);
END;
--> statement-breakpoint
IF OBJECT_ID(N'dbo.site_login_attempts', N'U') IS NULL
BEGIN
CREATE TABLE dbo.site_login_attempts (
id nvarchar(50) NOT NULL PRIMARY KEY, created_at nvarchar(30) NOT NULL
);
END;
