CREATE DATABASE IF NOT EXISTS tech_market;
USE tech_market;

CREATE TABLE IF NOT EXISTS Users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('customer', 'admin') DEFAULT 'customer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    image_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    stock_quantity INT DEFAULT 0,
    image_url VARCHAR(500),
    category_id INT,
    rating DECIMAL(2,1) DEFAULT 0,
    num_reviews INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES Categories(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS Orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    order_number VARCHAR(50) NOT NULL UNIQUE,
    status ENUM('placed', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'placed',
    subtotal DECIMAL(10, 2) NOT NULL,
    shipping_cost DECIMAL(10, 2) DEFAULT 0,
    tax DECIMAL(10, 2) DEFAULT 0,
    discount DECIMAL(10, 2) DEFAULT 0,
    total DECIMAL(10, 2) NOT NULL,
    shipping_first_name VARCHAR(100),
    shipping_last_name VARCHAR(100),
    shipping_email VARCHAR(100),
    shipping_phone VARCHAR(30),
    shipping_address VARCHAR(255),
    shipping_city VARCHAR(100),
    shipping_state VARCHAR(100),
    shipping_postal_code VARCHAR(20),
    shipping_country VARCHAR(100),
    shipping_method VARCHAR(50) DEFAULT 'Standard',
    payment_method VARCHAR(50),
    payment_card_last4 VARCHAR(4),
    payment_card_type VARCHAR(20),
    payment_status ENUM('pending', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS OrderItems (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT,
    product_name VARCHAR(200) NOT NULL,
    product_image VARCHAR(500),
    price DECIMAL(10, 2) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    FOREIGN KEY (order_id) REFERENCES Orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES Products(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS Reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    user_id INT NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES Products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_review (product_id, user_id)
);

INSERT INTO Users (name, email, password, role) VALUES
('Admin', 'admin@techmarket.com', '$2a$10$XOPbrlUPQdwdJUpSrIF6X.LbE14qsMmKGhM1A8W9iqrHnP1OSe.mK', 'admin');

INSERT INTO Categories (name, description, image_url) VALUES
('Laptops', 'High-performance laptops for work and gaming', 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400'),
('Smartphones', 'Latest smartphones with cutting-edge technology', 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400'),
('Headphones', 'Premium audio equipment and headphones', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400'),
('Accessories', 'Tech accessories, cables, and peripherals', 'https://images.unsplash.com/photo-1625772452859-1c03d5bf1137?w=400'),
('Tablets', 'Tablets for productivity and entertainment', 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400'),
('Gaming', 'Gaming consoles and accessories', 'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=400');

INSERT INTO Products (name, description, price, stock_quantity, image_url, category_id, rating, num_reviews) VALUES
('MacBook Pro 16"', 'Apple M3 Pro chip, 18GB RAM, 512GB SSD.', 2499.99, 15, 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400', 1, 4.8, 124),
('Dell XPS 15', 'Intel i7, 16GB RAM, 512GB SSD, OLED display.', 1799.99, 20, 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=400', 1, 4.5, 89),
('ThinkPad X1 Carbon', 'Business ultrabook, Intel i7, 16GB RAM.', 1499.99, 12, 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=400', 1, 4.6, 67),
('iPhone 15 Pro', 'A17 Pro chip, 256GB, Titanium design.', 1199.99, 30, 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400', 2, 4.7, 203),
('Samsung Galaxy S24', 'AI-powered, 128GB, Dynamic AMOLED.', 899.99, 25, 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400', 2, 4.4, 156),
('Google Pixel 8', 'Tensor G3, 128GB, best-in-class camera.', 699.99, 18, 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400', 2, 4.3, 98),
('Sony WH-1000XM5', 'Industry-leading noise cancellation, 30hr battery.', 349.99, 40, 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=400', 3, 4.9, 312),
('AirPods Pro 2', 'Active noise cancellation, spatial audio.', 249.99, 50, 'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=400', 3, 4.6, 187),
('Bose QC Ultra', 'Immersive audio, world-class noise cancellation.', 429.99, 22, 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=400', 3, 4.7, 145),
('USB-C Hub 7-in-1', 'HDMI 4K, USB 3.0, SD card reader.', 49.99, 100, 'https://images.unsplash.com/photo-1625842268584-8f3296236761?w=400', 4, 4.2, 76),
('Mechanical Keyboard', 'RGB backlit, Cherry MX switches, wireless.', 129.99, 35, 'https://images.unsplash.com/photo-1601445638532-3c6f6c3aa1d6?w=400', 4, 4.5, 92),
('iPad Air M2', 'M2 chip, 10.9" Liquid Retina, 128GB.', 599.99, 28, 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400', 5, 4.6, 134),
('Samsung Galaxy Tab S9', 'Snapdragon 8 Gen 2, 11" AMOLED, S Pen.', 449.99, 20, 'https://images.unsplash.com/photo-1632882765546-1ee75f53becb?w=400', 5, 4.4, 88),
('PlayStation 5', 'Next-gen gaming, 825GB SSD, 4K gaming.', 499.99, 10, 'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=400', 6, 4.8, 256),
('Nintendo Switch OLED', '7-inch OLED screen, 64GB.', 349.99, 30, 'https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?w=400', 6, 4.7, 198),
('Wireless Mouse MX3', 'Ergonomic, multi-device, USB-C charging.', 79.99, 60, 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400', 4, 4.3, 112);
