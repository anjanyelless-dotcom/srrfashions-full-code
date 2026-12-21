exports.up = pgm => {
    pgm.sql(`
      CREATE TABLE IF NOT EXISTS sms_campaigns (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        offer_id INTEGER REFERENCES offers(id) ON DELETE SET NULL,
        message TEXT NOT NULL,
        template_id VARCHAR(100),
        sender_id VARCHAR(100),
        status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
        total_recipients INTEGER DEFAULT 0,
        sent_count INTEGER DEFAULT 0,
        failed_count INTEGER DEFAULT 0,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT sms_campaigns_status_check CHECK (status IN ('DRAFT', 'SENDING', 'COMPLETED', 'PARTIALLY_FAILED', 'FAILED'))
      )
    `);

    pgm.sql(`
      CREATE INDEX IF NOT EXISTS idx_sms_campaigns_offer_id ON sms_campaigns(offer_id)
    `);

    pgm.sql(`
      CREATE INDEX IF NOT EXISTS idx_sms_campaigns_status ON sms_campaigns(status)
    `);

    pgm.sql(`
      CREATE INDEX IF NOT EXISTS idx_sms_campaigns_created_at ON sms_campaigns(created_at DESC)
    `);

    pgm.sql(`
      CREATE TABLE IF NOT EXISTS sms_campaign_recipients (
        id SERIAL PRIMARY KEY,
        campaign_id INTEGER NOT NULL REFERENCES sms_campaigns(id) ON DELETE CASCADE,
        customer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        mobile VARCHAR(20) NOT NULL,
        provider_message_id VARCHAR(255),
        status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
        error_message TEXT,
        sent_at TIMESTAMP,
        delivered_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT sms_campaign_recipients_status_check CHECK (status IN ('PENDING', 'SENT', 'FAILED', 'DELIVERED'))
      )
    `);

    pgm.sql(`
      CREATE INDEX IF NOT EXISTS idx_sms_campaign_recipients_campaign_id ON sms_campaign_recipients(campaign_id)
    `);

    pgm.sql(`
      CREATE INDEX IF NOT EXISTS idx_sms_campaign_recipients_customer_id ON sms_campaign_recipients(customer_id)
    `);

    pgm.sql(`
      CREATE INDEX IF NOT EXISTS idx_sms_campaign_recipients_mobile ON sms_campaign_recipients(mobile)
    `);

    pgm.sql(`
      CREATE INDEX IF NOT EXISTS idx_sms_campaign_recipients_status ON sms_campaign_recipients(status)
    `);

    pgm.sql(`
      CREATE INDEX IF NOT EXISTS idx_sms_campaign_recipients_provider_message_id ON sms_campaign_recipients(provider_message_id)
    `);

}; exports.down = pgm => {
    pgm.sql('DROP TABLE IF EXISTS sms_campaign_recipients CASCADE');
    pgm.sql('DROP TABLE IF EXISTS sms_campaigns CASCADE');
};
