To manage container images using registry

1. create resource group on azure portal/terminal
2. login to azure using terminal azure cli
3. do acr login
4. using docker build command create container for the image, using dockerfile kept in repo, it will create container.
5. push the image to azure registry ( acr) using docker push with registry name
6. inside repository tab, we can find our image pushed

Build and run images using azure container registry tasks

1. Instead of using docker build , here we use acr build to directly create app ( container) for our image, with registry and image name.
2. instad of using acr build command manually if you want to trigger with github actions.
3. for this create azure tasks, using cli or portal, give registry name, trigger ( github), task name.
4. instead of running azure tasks manually we can trigger it with github actions.

deploy containers to azure app service

1. create web app on azure portal
2. fill details , registry, image, tag, resource group etc.
3. click create, it will be deployed
4. another way to do is azure cli, create app service plan, then web app create
