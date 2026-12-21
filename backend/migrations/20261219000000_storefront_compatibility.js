exports.up=pgm=>{
  pgm.sql("ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_notes text");
  pgm.sql("ALTER TABLE referral_rewards ADD COLUMN IF NOT EXISTS used_at timestamp");
  pgm.sql("ALTER TABLE referrals DROP CONSTRAINT IF EXISTS referrals_status_check");
  pgm.sql("ALTER TABLE referrals ADD CONSTRAINT referrals_status_check CHECK(status IN ('PENDING','REGISTERED','QUALIFIED','REWARD_AVAILABLE','REWARD_USED','DISABLED'))");
};
exports.down=false;
