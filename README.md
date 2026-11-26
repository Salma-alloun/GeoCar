# 🚗 GeoCar – Plateforme de Location de Voitures avec Suivi GPS en Temps Réel

**GeoCar** est une application mobile de location de voitures intégrant un système de suivi GPS en temps réel grâce à un pipeline Big Data basé sur **Apache Kafka, Apache Spark, Apache Sedona et PostgreSQL/PostGIS**.

La plateforme permet aux clients de rechercher et de réserver des véhicules, tout en offrant aux managers une interface de gestion de flotte et de visualisation des déplacements des véhicules sur une carte interactive.

---

## 📋 Table des matières

1. [Architecture du projet](#-architecture-du-projet)
2. [Prérequis](#-prérequis)
3. [Installation du Backend (NestJS)](#-installation-du-backend-nestjs)
4. [Installation du Frontend (React Native / Expo)](#-installation-du-frontend-react-native--expo)
5. [Configuration du pipeline Big Data](#-configuration-du-pipeline-big-data)
   - [Étape 1 : Démarrer PostgreSQL](#étape-1--démarrer-postgresql)
   - [Étape 2 : Lancer Kafka](#étape-2--lancer-kafka)
   - [Étape 3 : Créer le topic Kafka](#étape-3--créer-le-topic-kafka)
   - [Étape 4 : Lancer Spark](#étape-4--lancer-spark)
   - [Étape 5 : Créer le script de traitement](#étape-5--créer-le-script-de-traitement)
   - [Étape 6 : Exécuter le traitement Spark](#étape-6--exécuter-le-traitement-spark)
6. [Utilisation de l'application](#-utilisation-de-lapplication)
7. [Vérification du pipeline Big Data](#-vérification-du-pipeline-big-data)
8. [Auteure](#-auteure)
9. [Licence](#-licence)

---

## 🏗️ Architecture du projet

Le projet GeoCar est organisé en trois composants principaux :

### 1. Backend – NestJS

Le backend expose une API REST permettant de gérer :

- L'authentification et la gestion des utilisateurs.
- Les véhicules et leur disponibilité.
- Les réservations et les locations.
- La gestion des agences et des flottes.
- La transmission des positions GPS.

### 2. Frontend – React Native / Expo

L'application mobile propose deux interfaces principales :

**Espace Client :**
- Recherche de voitures disponibles.
- Réservation de véhicules.
- Démarrage et arrêt d'une location.
- Transmission de la position GPS.
- Visualisation de sa position en temps réel.

**Espace Manager :**
- Tableau de bord avec les statistiques de l'agence.
- Gestion des véhicules et des réservations.
- Suivi GPS de la flotte en temps réel.
- Consultation de l'historique des trajets.

### 3. Pipeline Big Data

Le pipeline Big Data assure la collecte, le traitement et le stockage des positions GPS.

| Technologie | Rôle |
|---|---|
| Apache Kafka | Collecte et transmission des positions GPS sous forme de flux de messages. |
| Apache Spark | Traitement des flux de données en temps réel. |
| Apache Sedona | Extension permettant le traitement des données géospatiales avec Spark. |
| PostgreSQL | Stockage des données de l'application. |
| PostGIS | Gestion et exploitation des données géographiques. |

**Flux de traitement :**

```text
Application Mobile
       |
       | Positions GPS
       v
   Apache Kafka
       |
       | Topic : positions_gps
       v
   Apache Spark
       |
       | Traitement des flux
       v
   PostgreSQL / PostGIS
       |
       v
  Historique GPS
       |
       v
Visualisation sur la carte
```

---

## ⚙️ Prérequis

Avant de commencer, assurez-vous d'avoir installé les outils suivants :

- **Node.js** : version 18 ou supérieure.
- **npm** : gestionnaire de dépendances Node.js.
- **Docker Desktop** : pour exécuter Kafka et Spark.
- **PostgreSQL 18** : avec l'extension PostGIS activée.
- **Expo Go** : pour tester l'application mobile sur un téléphone.
- **Git** : pour cloner le projet.

---

## 🚀 Installation du Backend (NestJS)

### 1. Cloner le dépôt

```bash
git clone https://github.com/Salma-alloun/GeoCar.git
```

Accéder au dossier backend :

```bash
cd GeoCar/backend
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Configurer les variables d'environnement

Créer un fichier `.env` à la racine du dossier `backend` :

```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=votre_mot_de_passe
DB_DATABASE=geocar

JWT_SECRET=votre_secret_jwt

KAFKA_BROKER=192.168.1.3:9092
```

**Remarque :** Remplacez les valeurs par vos propres paramètres de connexion. L'adresse IP `192.168.1.3` doit correspondre à l'adresse IP locale de votre ordinateur.

### 4. Démarrer le backend

```bash
npm run start:dev
```

Le serveur backend sera accessible à l'adresse suivante :

```text
http://localhost:3000
```

---

## 📱 Installation du Frontend (React Native / Expo)

### 1. Accéder au dossier mobile

Depuis la racine du projet :

```bash
cd GeoCar/mobile
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Configurer l'URL de l'API

Ouvrir le fichier :

```text
mobile/src/api/client.ts
```

Modifier la constante `BASE_URL` avec l'adresse IP locale de votre ordinateur :

```typescript
const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.3:3000';
```

**Important :** Le téléphone et l'ordinateur doivent être connectés au même réseau Wi-Fi. Utilisez l'adresse IP locale de votre ordinateur afin que le téléphone puisse accéder au backend.

### 4. Démarrer l'application mobile

```bash
npx expo start
```

Scannez ensuite le QR Code affiché dans le terminal avec l'application **Expo Go** installée sur votre téléphone.

---

## 🔥 Configuration du pipeline Big Data

Cette section décrit les étapes nécessaires pour mettre en place l'environnement de streaming GPS avec Kafka, Spark et PostgreSQL.

### Étape 1 : Démarrer PostgreSQL

Assurez-vous que le serveur PostgreSQL est démarré.

Vérifiez également que :

- La base de données `geocar` existe.
- L'extension PostGIS est activée.
- La table `gps_history` est créée et contient les colonnes nécessaires au stockage des positions GPS.

### Étape 2 : Lancer Kafka

Ouvrir PowerShell et exécuter les commandes suivantes.

**Nettoyer les anciens conteneurs :**

```powershell
docker stop kafka spark-sedona
docker rm kafka spark-sedona
```

**Démarrer Kafka :**

```powershell
docker run -d --name kafka --network geocar-net -p 9092:9092 -e KAFKA_NODE_ID=1 -e KAFKA_PROCESS_ROLES=broker,controller -e KAFKA_CONTROLLER_QUORUM_VOTERS=1@kafka:9093 -e KAFKA_LISTENERS=PLAINTEXT://0.0.0.0:9092,CONTROLLER://0.0.0.0:9093 -e KAFKA_ADVERTISED_LISTENERS=PLAINTEXT://192.168.1.3:9092 -e KAFKA_CONTROLLER_LISTENER_NAMES=CONTROLLER -e KAFKA_INTER_BROKER_LISTENER_NAME=PLAINTEXT -e KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR=1 -e KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR=1 -e KAFKA_TRANSACTION_STATE_LOG_MIN_ISR=1 apache/kafka:4.4.0
```

**Remarque :** Remplacez `192.168.1.3` par l'adresse IP locale de votre ordinateur.

Le réseau Docker `geocar-net` doit exister avant le démarrage du conteneur.

S'il n'existe pas, créez-le avec :

```powershell
docker network create geocar-net
```

### Étape 3 : Créer le topic Kafka

Attendre quelques secondes pour permettre à Kafka de démarrer, puis exécuter :

```powershell
docker exec kafka /opt/kafka/bin/kafka-topics.sh --create --topic positions_gps --bootstrap-server 192.168.1.3:9092 --partitions 3 --replication-factor 1
```

Le topic `positions_gps` recevra les messages contenant les positions GPS des véhicules.

### Étape 4 : Lancer Spark

Démarrer le conteneur Spark :

```powershell
docker run -d --name spark-sedona --network geocar-net -p 8080:8080 -p 7077:7077 -p 4040:4040 geocar-spark:sedona tail -f /dev/null
```

Accéder au conteneur :

```powershell
docker exec -it spark-sedona bash
```

Installer le connecteur Python pour PostgreSQL :

```bash
pip install psycopg2-binary
```

### Étape 5 : Créer le script de traitement

À l'intérieur du conteneur Spark, créer le fichier suivant :

```bash
cat > /tmp/spark_postgres.py << 'EOF'
from pyspark.sql import SparkSession
from pyspark.sql.functions import from_json, col
from pyspark.sql.types import StructType, StructField, StringType, DoubleType
import psycopg2

spark = SparkSession.builder \
    .appName("GeoCar_GPS_To_Postgres") \
    .config("spark.jars.packages", "org.apache.spark:spark-sql-kafka-0-10_2.12:3.3.2") \
    .getOrCreate()

spark.sparkContext.setLogLevel("WARN")

schema = StructType([
    StructField("vehicle_id", StringType(), True),
    StructField("reservation_id", StringType(), True),
    StructField("lat", DoubleType(), True),
    StructField("lon", DoubleType(), True),
    StructField("timestamp", StringType(), True)
])

df = spark \
    .readStream \
    .format("kafka") \
    .option("kafka.bootstrap.servers", "192.168.1.3:9092") \
    .option("subscribe", "positions_gps") \
    .option("startingOffsets", "latest") \
    .load()

parsed_df = df.selectExpr("CAST(value AS STRING)") \
    .select(from_json(col("value"), schema).alias("data")) \
    .select("data.*")


def write_to_postgres(batch_df, batch_id):
    if batch_df.count() == 0:
        return

    rows = batch_df.collect()

    conn = psycopg2.connect(
        dbname="geocar",
        user="postgres",
        password="salma",
        host="host.docker.internal",
        port="5432"
    )

    cursor = conn.cursor()

    for row in rows:
        cursor.execute("""
            INSERT INTO gps_history (vehicle_id, position, recorded_at)
            VALUES (
                %s,
                ST_SetSRID(ST_MakePoint(%s, %s), 4326)::geography,
                NOW()
            )
        """, (row.vehicle_id, row.lon, row.lat))

    conn.commit()
    cursor.close()
    conn.close()

    print(
        f"Batch {batch_id} : "
        f"{len(rows)} position(s) enregistrée(s) en base."
    )


query = parsed_df.writeStream \
    .foreachBatch(write_to_postgres) \
    .outputMode("append") \
    .start()

query.awaitTermination()
EOF
```

**Configuration à vérifier :**

Dans le script, adaptez les paramètres suivants à votre environnement :

- `192.168.1.3` : adresse IP de l'ordinateur hébergeant Kafka.
- `dbname` : nom de la base PostgreSQL.
- `user` : utilisateur PostgreSQL.
- `password` : mot de passe PostgreSQL.
- `host.docker.internal` : permet au conteneur Docker d'accéder au serveur PostgreSQL installé sur l'hôte.

### Étape 6 : Exécuter le traitement Spark

Toujours à l'intérieur du conteneur Spark, lancer :

```bash
/spark/bin/spark-submit \
  --packages org.apache.spark:spark-sql-kafka-0-10_2.12:3.3.2 \
  /tmp/spark_postgres.py
```

Attendre l'apparition du premier batch dans le terminal.

Laisser ce processus actif pour permettre le traitement continu des positions GPS.

---

## 🎯 Utilisation de l'application

### 👤 Espace Client

1. **Connexion :** Se connecter avec un compte client.
2. **Réservation :** Rechercher une voiture disponible, sélectionner les dates et effectuer la réservation.
3. **Démarrage de la location :** Accéder à l'onglet « Historique », puis cliquer sur « Démarrer la location ».
4. **Suivi GPS :** Une fois la location démarrée, l'application active le suivi GPS et transmet la position du véhicule toutes les 10 secondes.
5. **Visualisation :** Cliquer sur « Suivre ma voiture » pour visualiser la position sur une carte en temps réel.
6. **Arrêt du suivi :** À la fin de la location, cliquer sur « Arrêter le suivi GPS ».

### 🏢 Espace Manager

1. **Connexion :** Se connecter avec un compte manager.
2. **Dashboard :** Consulter les statistiques de l'agence.
3. **Suivi en temps réel :** Cliquer sur « Suivre mes voitures (Temps Réel) » pour visualiser les véhicules de la flotte sur la carte.
4. **Historique des trajets :** Accéder à l'onglet « Historique Trajets » pour consulter les itinéraires parcourus.
5. **Gestion de la flotte :** Ajouter ou supprimer des véhicules et gérer les réservations.

---

## 🔄 Vérification du pipeline Big Data

Pour vérifier le bon fonctionnement du pipeline, démarrer une location depuis l'application mobile.

Les positions GPS envoyées par l'application sont :

1. Transmises au topic Kafka `positions_gps`.
2. Consommées par Spark à travers le connecteur Kafka.
3. Transformées en données exploitables.
4. Insérées dans la table `gps_history` de PostgreSQL/PostGIS.

**Exemple de résultat dans le terminal Spark :**

```text
Batch 1 : 1 position(s) enregistrée(s) en base.
```

Ce message indique qu'un batch contenant une position GPS a été traité et que l'insertion dans PostgreSQL a été effectuée.

Vous pouvez également vérifier les données directement dans PostgreSQL :

```sql
SELECT
    vehicle_id,
    ST_AsText(position::geometry) AS position,
    recorded_at
FROM gps_history
ORDER BY recorded_at DESC;
```

---

## 👩‍💻 Auteure

**Salma Alloun**

Développement Backend, Frontend et Pipeline Big Data.

---

## 📄 Licence

Ce projet a été réalisé dans le cadre d'un projet académique.

Toute reproduction ou réutilisation du projet nécessite l'autorisation préalable de son auteure.
