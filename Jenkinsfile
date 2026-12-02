pipeline {
    agent any
    options {
        skipDefaultCheckout(true)
        disableConcurrentBuilds()
        timestamps()
    }
    stages {
        stage('Checkout GitHub') { steps { checkout scm } }
        stage('Fetch Secrets - Infisical') {
            steps {
                withCredentials([string(credentialsId: 'tokenjoao', variable: 'INFISICAL_TOKEN')]) {
                    sh '''
                        set +x
                        set -eu
                        umask 077
                        rm -f .env
                        npx -y @infisical/cli export --env="dev" --path="/cinema-gateway" --token="$INFISICAL_TOKEN" > .env
                        test -s .env
                    '''
                }
            }
        }
        stage('Validar Docker Compose') { steps { sh 'docker compose -p cinema-gateway config --quiet' } }
        stage('Testes') { steps { sh 'docker build --target test .' } }
        stage('Construir Imagem Docker') { steps { sh 'docker compose -p cinema-gateway build' } }
        stage('Deploy Docker') { steps { sh 'docker compose -p cinema-gateway up -d --no-build --force-recreate cinema-gateway' } }
        stage('Verificar Container') {
            steps {
                sh '''
                    set -eu
                    for i in $(seq 1 30); do
                        if docker exec cinema-gateway node -e 'fetch("http://127.0.0.1:7511/live").then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))'; then break; fi
                        sleep 2
                    done
                    docker exec cinema-gateway node -e '
                        (async()=>{
                            for(const path of ["/live","/health","/cinema/gateway/filmes","/cinema/gateway/sessoes"]){
                                const r=await fetch("http://127.0.0.1:7511"+path,{signal:AbortSignal.timeout(5000)});
                                console.log(path+" HTTP "+r.status);
                                if(!r.ok) process.exit(1);
                                await r.arrayBuffer();
                            }
                        })().catch(e=>{console.error(e.message);process.exit(1)})'
                '''
            }
        }
    }
    post {
        always { sh 'set +x; rm -f .env' }
        success { echo 'CINEMA GATEWAY - deploy concluído - porta 7511' }
        failure { echo 'CINEMA GATEWAY - falha no pipeline; verificar logs e conectividade' }
    }
}
