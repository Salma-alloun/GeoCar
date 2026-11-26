🚗 GeoCar - Plateforme de Location de Voitures avec Suivi GPS Temps Réel
GeoCar est une application complète de location de voitures qui intègre un suivi GPS en temps réel via un pipeline Big Data (Kafka + Spark + Sedona + PostgreSQL/PostGIS). Les clients peuvent réserver des véhicules, et les managers peuvent suivre leurs flottes sur une carte.

📋 Table des matières
Architecture du projet

Prérequis

Installation du Backend (NestJS)

Installation du Frontend (React Native / Expo)

Pipeline Big Data : Kafka + Spark + PostgreSQL

Utilisation de l'application

Auteurs

🏗️ Architecture du projet <a name="architecture"></a>
Le projet est divisé en 3 grandes parties :

Backend (NestJS) : Gère l'authentification, les réservations, les véhicules et l'API REST.

Frontend (React Native / Expo) : Application mobile pour les clients (recherche, réservation, suivi GPS) et les managers (gestion de flotte, suivi des trajets).

Pipeline Big Data :

PostgreSQL/PostGIS : Stockage des données (véhicules, réservations, historique GPS).

Kafka : Bus de messages pour le streaming des positions GPS en temps réel.

Spark + Sedona : Traitement des flux GPS et écriture dans PostgreSQL.

⚙️ Prérequis <a name="prerequis"></a>
Node.js (v18 ou supérieur)

Docker Desktop (pour Kafka, Spark, PostgreSQL)

PostgreSQL 18 (installé localement avec PostGIS)

Expo Go (sur votre téléphone pour tester l'application mobile)

Git

🚀 Installation du Backend (NestJS) <a name="backend"></a>
Cloner le projet :

bash
git clone https://github.com/Salma-alloun/GeoCar.git
cd GeoCar/backend
Installer les dépendances :

bash
npm install
Configurer la base de données :
Créez un fichier .env à la racine du dossier backend :

env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=votre_mot_de_passe
DB_DATABASE=geocar
JWT_SECRET=votre_secret_jwt
KAFKA_BROKER=192.168.1.3:9092 # Remplacez par votre IP Wi-Fi locale
Lancer le backend :

bash
npm run start:dev
Le backend sera accessible sur http://localhost:3000.

📱 Installation du Frontend (React Native / Expo) <a name="frontend"></a>
Aller dans le dossier mobile :

bash
cd GeoCar/mobile
Installer les dépendances :

bash
npm install
Configurer l'adresse de l'API :
Ouvrez src/api/client.ts et modifiez la ligne BASE_URL avec l'IP de votre PC :

typescript
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.3:3000';
Lancer l'application :

bash
npx expo start
Scannez le QR code avec Expo Go sur votre téléphone (connecté au même Wi-Fi que votre PC).

🔥 Pipeline Big Data : Kafka + Spark + PostgreSQL <a name="bigdata"></a>
Cette section explique comment lancer l'environnement de streaming pour le suivi GPS.

🛠️ Étape 1 : Lancer PostgreSQL
Assurez-vous que PostgreSQL est démarré sur votre machine. Vérifiez que la base geocar existe et que PostGIS est activé.

🛠️ Étape 2 : Nettoyer et lancer Kafka
Ouvrez PowerShell et exécutez :

powershell
# Nettoyer les anciens conteneurs
docker stop kafka spark-sedona
docker rm kafka spark-sedona

# Lancer Kafka avec l'IP de votre PC (ex: 192.168.1.3)
docker run -d --name kafka --network geocar-net -p 9092:9092 -e KAFKA_NODE_ID=1 -e KAFKA_PROCESS_ROLES=broker,controller -e KAFKA_CONTROLLER_QUORUM_VOTERS=1@kafka:9093 -e KAFKA_LISTENERS=PLAINTEXT://0.0.0.0:9092,CONTROLLER://0.0.0.0:9093 -e KAFKA_ADVERTISED_LISTENERS=PLAINTEXT://192.168.1.3:9092 -e KAFKA_CONTROLLER_LISTENER_NAMES=CONTROLLER -e KAFKA_INTER_BROKER_LISTENER_NAME=PLAINTEXT -e KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR=1 -e KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR=1 -e KAFKA_TRANSACTION_STATE_LOG_MIN_ISR=1 apache/kafka:4.4.0
🛠️ Étape 3 : Créer le topic positions_gps
Attendez 10 secondes que Kafka démarre, puis :

powershell
docker exec kafka /opt/kafka/bin/kafka-topics.sh --create --topic positions_gps --bootstrap-server 192.168.1.3:9092 --partitions 3 --replication-factor 1
🛠️ Étape 4 : Lancer Spark et installer psycopg2
powershell
# Lancer le conteneur Spark
docker run -d --name spark-sedona --network geocar-net -p 8080:8080 -p 7077:7077 -p 4040:4040 geocar-spark:sedona tail -f /dev/null

# Entrer dans le conteneur
docker exec -it spark-sedona bash

# Installer le connecteur Python pour PostgreSQL
pip install psycopg2-binary
🛠️ Étape 5 : Créer le script Spark
Toujours dans le conteneur Spark, créez le fichier /tmp/spark_postgres.py :

bash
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
            VALUES (%s, ST_SetSRID(ST_MakePoint(%s, %s), 4326)::geography, NOW())
        """, (row.vehicle_id, row.lon, row.lat))
    
    conn.commit()
    cursor.close()
    conn.close()
    print(f"✅ Batch {batch_id} : {len(rows)} position(s) enregistrée(s) en base.")

query = parsed_df.writeStream \
    .foreachBatch(write_to_postgres) \
    .outputMode("append") \
    .start()

query.awaitTermination()
EOF
🛠️ Étape 6 : Lancer Spark
bash
/spark/bin/spark-submit --packages org.apache.spark:spark-sql-kafka-0-10_2.12:3.3.2 /tmp/spark_postgres.py
Attendez que Batch: 0 s'affiche. Laissez ce terminal ouvert.

🎯 Utilisation de l'application <a name="utilisation"></a>
👤 Côté Client
Connexion : Connectez-vous avec un compte client.

Réservation : Cherchez une voiture disponible, choisissez les dates et payez.

Démarrer la location : Allez dans "Historique", cliquez sur "Démarrer la location". Le GPS s'active et envoie votre position toutes les 10 secondes.

Suivre ma voiture : Cliquez sur "Suivre ma voiture" pour voir votre position sur la carte en temps réel.

Arrêter le suivi : Quand vous avez terminé, cliquez sur "Arrêter le suivi GPS".

🏢 Côté Manager
Connexion : Connectez-vous avec un compte manager.

Dashboard : Consultez les statistiques de votre agence.

Suivi en temps réel : Cliquez sur "Suivre mes voitures (Temps Réel)" pour voir toutes vos voitures en mouvement.

Historique des trajets : Allez dans l'onglet "Historique Trajets" pour voir la ligne bleue du trajet d'une voiture.

Gestion : Ajoutez/supprimez des voitures et gérez les réservations.

🔄 Vérifier que Spark fonctionne
Lorsqu'un client clique sur "Démarrer la location", regardez le terminal Spark :

text
✅ Batch 1 : 1 position(s) enregistrée(s) en base.
Cela signifie que la position a été enregistrée dans PostgreSQL.

👥 Auteurs <a name="auteurs"></a>
Salma Alloun - Développement Backend, Frontend et Pipeline Big Data.

📄 Licence
Ce projet est réalisé dans le cadre d'un projet académique. Toute reproduction est interdite sans autorisation.

