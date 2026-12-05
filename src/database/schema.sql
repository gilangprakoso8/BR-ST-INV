
CREATE DATABASE IF NOT EXISTS stock_id_sys;

USE stock_id_sys;


-- =========================================
-- 1. STOCK CLASSIFICATIONS
-- =========================================

CREATE TABLE IF NOT EXISTS stock_classifications (
    classification_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    subindustry_code VARCHAR(20) NOT NULL UNIQUE,
    sector VARCHAR(100) NOT NULL,
    subsector VARCHAR(150),
    industry VARCHAR(150),
    subindustry VARCHAR(150),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);


-- =========================================
-- 2. STOCKS
-- =========================================

CREATE TABLE IF NOT EXISTS stocks (
    stock_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    ticker VARCHAR(10) NOT NULL UNIQUE,
    company_name VARCHAR(255) NOT NULL,
    listing_date DATE,
    listed_shares BIGINT UNSIGNED,
    listing_board VARCHAR(50),

    classification_id BIGINT UNSIGNED NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_stocks_classification
        FOREIGN KEY (classification_id)
        REFERENCES stock_classifications(classification_id)
        ON UPDATE CASCADE
        ON DELETE SET NULL
);


-- =========================================
-- 3. STOCK SCREENER SNAPSHOTS
-- =========================================

CREATE TABLE IF NOT EXISTS stock_screener_snapshots (
    snapshot_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    stock_id BIGINT UNSIGNED NULL,
    ticker VARCHAR(10) NOT NULL,
    company_name VARCHAR(255) NOT NULL,

    classification_id BIGINT UNSIGNED NULL,

    snapshot_date DATE NOT NULL,

    per DECIMAL(18,6),
    pbv DECIMAL(18,6),
    roe_percent DECIMAL(18,6),
    roa_percent DECIMAL(18,6),
    der DECIMAL(18,6),
    npm_percent DECIMAL(18,6),

    market_cap DECIMAL(30,2),
    total_revenue DECIMAL(30,2),

    change_4w_percent DECIMAL(18,6),
    change_13w_percent DECIMAL(18,6),
    change_26w_percent DECIMAL(18,6),
    change_52w_percent DECIMAL(18,6),

    mtd DECIMAL(18,6),
    ytd DECIMAL(18,6),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_screener_ticker_date
        UNIQUE (ticker, snapshot_date),

    CONSTRAINT fk_snapshot_stock
        FOREIGN KEY (stock_id)
        REFERENCES stocks(stock_id)
        ON UPDATE CASCADE
        ON DELETE SET NULL,

    CONSTRAINT fk_snapshot_classification
        FOREIGN KEY (classification_id)
        REFERENCES stock_classifications(classification_id)
        ON UPDATE CASCADE
        ON DELETE SET NULL,

    INDEX idx_snapshot_date (snapshot_date),
    INDEX idx_snapshot_stock (stock_id)
);


-- =========================================
-- 4. STOCK INDICES
-- =========================================

CREATE TABLE IF NOT EXISTS stock_indices (
    index_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    index_code VARCHAR(50) NOT NULL UNIQUE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- =========================================
-- 5. STOCK SCREENER INDEX MAP
-- =========================================

CREATE TABLE IF NOT EXISTS stock_screener_index_map (
    snapshot_id BIGINT UNSIGNED NOT NULL,
    index_id BIGINT UNSIGNED NOT NULL,

    PRIMARY KEY (snapshot_id, index_id),

    CONSTRAINT fk_map_snapshot
        FOREIGN KEY (snapshot_id)
        REFERENCES stock_screener_snapshots(snapshot_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT fk_map_index
        FOREIGN KEY (index_id)
        REFERENCES stock_indices(index_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);


CREATE TABLE IF NOT EXISTS stock_technical_indicators (
    indicator_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    stock_id BIGINT UNSIGNED NOT NULL,
    ticker VARCHAR(20) NOT NULL,
    indicator_date DATE NOT NULL,

    sma_20 DECIMAL(20,6) NULL,
    sma_50 DECIMAL(20,6) NULL,

    ema_12 DECIMAL(20,6) NULL,
    ema_26 DECIMAL(20,6) NULL,

    rsi_14 DECIMAL(12,6) NULL,

    macd_line DECIMAL(20,6) NULL,
    macd_signal DECIMAL(20,6) NULL,
    macd_histogram DECIMAL(20,6) NULL,

    atr_14 DECIMAL(20,6) NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT uq_technical_ticker_date
        UNIQUE (ticker, indicator_date),

    CONSTRAINT fk_technical_stock
        FOREIGN KEY (stock_id)
        REFERENCES stocks(stock_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    INDEX idx_technical_stock_date (stock_id, indicator_date),
    INDEX idx_technical_date (indicator_date)
);


-- -------------------------------------------------
ALTER TABLE stock_daily_prices
    ADD COLUMN api_unix_date BIGINT UNSIGNED null COMMENT 'Tanggal perdagangan',
    ADD COLUMN lot BIGINT UNSIGNED null COMMENT 'Lembar Saham Dalam lot 1 x 100',
    ADD COLUMN foreign_buy DECIMAL(30,2) null COMMENT 'Analisis Transaksi Inverstor asing',
    ADD COLUMN foreign_sell DECIMAL(30,2) null COMMENT 'Analisis Transaksi Inverstor asing',
    ADD COLUMN foreign_net DECIMAL(30,2) null COMMENT 'Analisis Transaksi Inverstor asing',
    ADD COLUMN foreign_flow DECIMAL(30,2) null COMMENT 'Analisis Transaksi Inverstor asing',
    ADD COLUMN shares_outstanding BIGINT UNSIGNED null COMMENT 'Informasi Jumlah saham',
    ADD COLUMN dividend DECIMAL(30,4) null COMMENT 'Informasi Jumlah Dividen',
    ADD COLUMN freq_analyzer DECIMAL(24,12) NULL,
    ADD COLUMN soxclose DECIMAL(30,2) NULL,
    ADD COLUMN raw_data JSON NULL;
