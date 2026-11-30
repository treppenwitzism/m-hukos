-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: restaurant_db
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Dumping data for table `categories`
--

/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
REPLACE INTO `categories` (`id`, `name`, `sort_order`) VALUES (1,'Mains',1),(2,'Sides',2),(3,'Drinks',3),(4,'Desserts',4);
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;

--
-- Dumping data for table `menu_items`
--

/*!40000 ALTER TABLE `menu_items` DISABLE KEYS */;
REPLACE INTO `menu_items` (`id`, `category_id`, `name`, `description`, `price`, `points_reward`, `points_cost`, `image_url`, `is_available`, `is_promoted`, `is_deleted`) VALUES (1,1,'Chicken Adobo','Chicken braised in soy sauce and vinegar, served with rice',160.00,10,100,NULL,1,1,0),(2,1,'Pork Sinigang','Sour tamarind soup with pork and vegetables',180.00,0,NULL,NULL,1,0,0),(3,2,'Lumpiang Shanghai','Crispy spring rolls, six pieces',90.00,0,NULL,NULL,1,0,0),(4,3,'Iced Tea','House-brewed, served cold',50.00,0,NULL,NULL,1,0,0),(5,3,'Calamansi Juice','Fresh calamansi, lightly sweetened',60.00,0,NULL,NULL,1,0,0),(6,4,'One Billion Cigarettes','ONE BILLION CIGARETTES',200.00,100,NULL,'https://cdn.mos.cms.futurecdn.net/9acFMiKT9AJDW7HqvTCg2T.jpg',1,0,0);
/*!40000 ALTER TABLE `menu_items` ENABLE KEYS */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-30 14:29:49
