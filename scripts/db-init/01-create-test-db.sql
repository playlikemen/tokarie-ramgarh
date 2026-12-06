SELECT 'CREATE DATABASE tokrie_test'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'tokrie_test')\gexec
