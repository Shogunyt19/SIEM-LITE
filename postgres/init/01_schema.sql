-- Enable uuid extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'analyst',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Assets
CREATE TABLE IF NOT EXISTS assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(100) NOT NULL DEFAULT 'server',
    ip_cidr TEXT[],
    hostname VARCHAR(255),
    labels JSONB DEFAULT '{}',
    criticality VARCHAR(50) NOT NULL DEFAULT 'medium',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- MITRE Techniques
CREATE TABLE IF NOT EXISTS mitre_techniques (
    id VARCHAR(20) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    tactic VARCHAR(100) NOT NULL,
    platform TEXT[],
    description TEXT
);

-- Sigma Rules
CREATE TABLE IF NOT EXISTS sigma_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    sigma_yaml TEXT NOT NULL,
    elastic_query TEXT,
    severity VARCHAR(50) NOT NULL DEFAULT 'medium',
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    enabled BOOLEAN NOT NULL DEFAULT true,
    author VARCHAR(255),
    tags TEXT,
    logsource_category VARCHAR(100),
    logsource_product VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Rule <-> MITRE mapping
CREATE TABLE IF NOT EXISTS rule_mitre_mapping (
    rule_id UUID REFERENCES sigma_rules(id) ON DELETE CASCADE,
    technique_id VARCHAR(20) REFERENCES mitre_techniques(id) ON DELETE CASCADE,
    PRIMARY KEY (rule_id, technique_id)
);

-- Alerts
CREATE TABLE IF NOT EXISTS alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id UUID REFERENCES sigma_rules(id) ON DELETE SET NULL,
    rule_title VARCHAR(255),
    severity VARCHAR(50) NOT NULL DEFAULT 'medium',
    status VARCHAR(50) NOT NULL DEFAULT 'open',
    asset_id UUID REFERENCES assets(id) ON DELETE SET NULL,
    asset_name VARCHAR(255),
    source_event JSONB,
    enrichment JSONB,
    assignee VARCHAR(255),
    es_doc_id VARCHAR(255),
    mitre_techniques TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at TIMESTAMPTZ
);

-- Alert Comments
CREATE TABLE IF NOT EXISTS alert_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_id UUID NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
    author VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status);
CREATE INDEX IF NOT EXISTS idx_alerts_rule ON alerts(rule_id);
CREATE INDEX IF NOT EXISTS idx_alerts_asset ON alerts(asset_id);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts(severity);
CREATE INDEX IF NOT EXISTS idx_alerts_es_doc_id ON alerts(es_doc_id);
CREATE INDEX IF NOT EXISTS idx_sigma_status ON sigma_rules(status);
CREATE INDEX IF NOT EXISTS idx_alerts_created ON alerts(created_at DESC);

-- Trigger: auto-update updated_at on sigma_rules
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS sigma_rules_updated_at ON sigma_rules;
CREATE TRIGGER sigma_rules_updated_at
    BEFORE UPDATE ON sigma_rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Sample assets
INSERT INTO assets (name, type, ip_cidr, hostname, criticality, labels) VALUES
    ('Web Server 01', 'server', ARRAY['10.0.1.10/32'], 'web-01.internal', 'critical', '{"env":"production","team":"devops"}'),
    ('Database Server', 'server', ARRAY['10.0.1.20/32'], 'db-01.internal', 'critical', '{"env":"production","team":"dba"}'),
    ('Dev Workstation', 'workstation', ARRAY['10.0.2.100/32'], 'dev-ws-01', 'low', '{"env":"development"}'),
    ('Firewall Edge', 'network', ARRAY['192.168.1.1/32'], 'fw-edge-01', 'high', '{"type":"perimeter"}'),
    ('AWS Cloud Gateway', 'cloud', ARRAY['0.0.0.0/0'], 'aws-gw', 'medium', '{"cloud":"aws","region":"us-east-1"}')
ON CONFLICT DO NOTHING;
