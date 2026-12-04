pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
    }

    environment {
        APP_NAME = 'cinema-gateway'
        APP_PORT = '7511'
        INFISICAL_ENV = 'dev'
        INFISICAL_PATH = '/cinema-filme'
    }

    stages {

        stage('Checkout GitHub') {
            steps {
                checkout scm
            }
        }

        stage('Fetch Secrets - Infisical') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'tokenjoao',
                        variable: 'INFISICAL_TOKEN'
                    )
                ]) {INGRESSO_URL: ${INGRESSO_URL:-}
                    sh '''
                        set +x
                        set -eu
                        umask 077

                        rm -f .env

                        npx -y @infisical/cli export \
                            --env="$INFISICAL_ENV" \
                            --path="$INFISICAL_PATH" \
                            --token="$INFISICAL_TOKEN" > .env

                        test -s .env

                        echo "Environment variables loaded successfully."
                    '''
                }
            }
        }

        stage('Validate Docker Compose') {
            steps {
                sh '''
                    docker compose config --quiet
                '''
            }
        }

        stage('Build Docker Image') {
            steps {
                sh '''
                    docker compose build
                '''
            }
        }

        stage('Deploy Gateway') {
            steps {
                sh '''
                    docker compose down --remove-orphans
                    docker compose up -d --no-build --force-recreate
                    docker compose ps
                '''
            }
        }

        
stage('Verify Gateway') {
    steps {
        sh '''
            echo "Waiting for Gateway..."

            for i in $(seq 1 15); do
                if curl -fsS "http://localhost:${APP_PORT}/live"; then
                    echo "Gateway is online."
                    break
                fi

                sleep 3
            done

            echo "Testing Gateway health..."
            curl -fsS "http://localhost:${APP_PORT}/health"

            echo "Testing Filmes endpoint..."
            curl -fsS "http://localhost:${APP_PORT}/cinema/gateway/filmes" > /dev/null

            echo "Testing Salas endpoint..."
            curl -fsS "http://localhost:${APP_PORT}/cinema/gateway/salas" > /dev/null

            echo "Testing Sessoes endpoint..."
            curl -fsS "http://localhost:${APP_PORT}/cinema/gateway/sessoes" > /dev/null

            echo "Testing Assentos endpoint..."
            curl -fsS "http://localhost:${APP_PORT}/cinema/gateway/assentos" > /dev/null

            echo "Testing Assentos Reservas endpoint..."
            curl -fsS "http://localhost:${APP_PORT}/cinema/gateway/assentos-reservas" > /dev/null

            echo "Testing Precos endpoint..."
            curl -fsS "http://localhost:${APP_PORT}/cinema/gateway/precos" > /dev/null

            echo "Testing Reservas endpoint..."
            curl -fsS "http://localhost:${APP_PORT}/cinema/gateway/reservas" > /dev/null

            echo "Testing Tickets endpoint..."
            curl -fsS "http://localhost:${APP_PORT}/cinema/gateway/tickets" > /dev/null

            echo "Gateway verification completed successfully."
        '''
    }
}

    }

    post {
        success {
            echo 'Cinema Gateway deployed successfully!'
        }

        failure {
            echo 'Cinema Gateway deployment failed.'

            sh '''
                docker compose ps -a || true
                docker compose logs --tail=100 || true
            '''
        }

        cleanup {
            sh '''
                rm -f .env
            '''
        }
    }
}
