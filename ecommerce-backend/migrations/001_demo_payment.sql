USE tech_market;

ALTER TABLE Orders
    ADD COLUMN payment_status ENUM('pending', 'paid', 'failed', 'refunded')
    NOT NULL DEFAULT 'pending'
    AFTER payment_card_type;
