
FROM laghmari/bigdata:spark

USER root

RUN apt-get update && \
    apt-get install -y python3-pip && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

RUN python3 -m pip install apache-sedona==1.4.1

ENV SPARK_HOME=/spark
ENV PATH=/spark/bin:$PATH
ENV PYTHONPATH=/spark/python:/spark/python/lib/pyspark.zip:/spark/python/lib/py4j-0.10.9.5-src.zip
