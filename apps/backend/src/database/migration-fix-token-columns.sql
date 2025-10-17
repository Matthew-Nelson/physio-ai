-- Migration to fix user_sessions table column types
-- Change VARCHAR(500) to TEXT for JWT tokens

-- Check if columns need to be altered
DO $$
BEGIN
    -- Check if token column is VARCHAR(500) and needs to be changed to TEXT
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_sessions' 
        AND column_name = 'token' 
        AND data_type = 'character varying' 
        AND character_maximum_length = 500
    ) THEN
        ALTER TABLE user_sessions ALTER COLUMN token TYPE TEXT;
        RAISE NOTICE 'Changed token column from VARCHAR(500) to TEXT';
    ELSE
        RAISE NOTICE 'Token column is already TEXT or does not exist';
    END IF;

    -- Check if refresh_token column is VARCHAR(500) and needs to be changed to TEXT
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_sessions' 
        AND column_name = 'refresh_token' 
        AND data_type = 'character varying' 
        AND character_maximum_length = 500
    ) THEN
        ALTER TABLE user_sessions ALTER COLUMN refresh_token TYPE TEXT;
        RAISE NOTICE 'Changed refresh_token column from VARCHAR(500) to TEXT';
    ELSE
        RAISE NOTICE 'Refresh_token column is already TEXT or does not exist';
    END IF;
END $$;
