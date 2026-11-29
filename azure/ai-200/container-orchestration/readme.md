Deploy application to azure container apps

1. Create container app on portal
2. add env variables for container app, with the help of save button we can see history of app, instead of overriding existing container ( revisions and replicas) in azure container apps.

implement event driven scaling using kubernetes event driven autoscaling ( keda )

1. azure service bus sits between worker and app sending work and worker processing it. if it pass it sends to app, if it repeatedly fails it adds to dead queue.
2. if in case app floods with lots of messages, we need azure service bus for auto scaling.
3. create azure service bus
4. create servicebus queue inside it, this queue keeps incoming messages flooding.
5. use acr build to create this container ( app) in registry with this image
6. create container app and add this app in it with image, min and max replicas, service bus name, queue name, number of message when we should scale etc

deploy application using aks

1. create a .yml file
2. it should have container name , image, ports etc
3. create aks cluster, with node count 1, generate ssh keys, image etc.
4.
