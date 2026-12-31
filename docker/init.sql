CREATE DATABASE petcarex_index CHARACTER SET utf8mb4;
CREATE DATABASE petcarex_non_index CHARACTER SET utf8mb4;
CREATE USER 'petcarex'@'%' IDENTIFIED BY 'petcarex_local';
GRANT ALL PRIVILEGES ON petcarex_index.* TO 'petcarex'@'%';
GRANT ALL PRIVILEGES ON petcarex_non_index.* TO 'petcarex'@'%';
