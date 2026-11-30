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

deploy application using aks ( azure kubernetes service )

1. create a .yml file like deployment.yml
2. it should have container name , image, ports ,replicas etc
3. create aks cluster, with node count 1, generate ssh keys, container registry (acr) etc. ( az aks create .....)
4. aks created, we need to get credentials using az aks get-credentials with resource name and container (app).
5. it will create kubeconfig file containing credentials
6. deploy these containers with yml file and kubect1 apply cli command
7. inside deployed kubernetes serive , we have workloads which contains our apps.
8. the pods section will show all replicas of all the apps.
9. we can increase number of replicas/pods ( scale up )

monitor and troubleshoot solutions on aks and container apps

1. if you check status with kubectl get pods, it will show like imagepullbackoff or anything related to issue.
2. kubectl describe pod ( with app name ) will give details info about issues.
3. we can check logs by kubectl log with pod name
