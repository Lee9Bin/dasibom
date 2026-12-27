# EC2에서 다시봄 운영하기

[README로 돌아가기](../README.md) · [운영 Compose](../infra/compose.production.yaml) · [Caddy 설정](../infra/Caddyfile)

운영 환경은 Amazon Linux 2023 단일 서버에 Caddy, Next.js, Spring Boot, MySQL을 함께 띄운다. GitHub Actions는 테스트와 빌드까지 수행한다. 운영 배포는 별도 명령으로 실행한다.

## 서버 준비

1. 기존 운영 구성은 서울 리전의 t3.micro, CPU 크레딧 standard, gp3 8GiB를 사용한다. 1GiB 메모리로 소규모 접속을 처리하는 구성이며 고가용성이나 외부 백업을 제공하지 않는다. AWS 비용, 크레딧, 만료일은 결제 콘솔에서 확인한다. 예산 알림만으로 과금을 차단할 수는 없다.
2. 전용 x86_64 인스턴스에서 [초기화 스크립트](../scripts/bootstrap-server.sh)를 검토한 뒤 `ec2-user`로 실행한다. Docker, Compose, 2GiB 스왑과 `/opt/dasibom` 디렉터리를 준비한다. 스왑 및 이미지 저장 공간을 먼저 확인한다.
3. DNS를 서버에 연결하고 TCP 80·443을 개방한다. SSH는 관리자의 IP에만 허용한다. 백엔드는 호스트 루프백으로만 연결되며 프런트엔드와 DB는 컨테이너 네트워크에서 통신한다.
4. 서버의 `/opt/dasibom/.env.production`에 [설정 예시](../infra/.env.production.example)를 따라 실제 값을 입력하고 파일 권한을 `600`으로 제한한다. `SITE_HOST`는 프로토콜과 경로를 뺀 호스트명이다. 두 DB 비밀번호는 서로 다르게 정한다. 비밀키와 설정 파일은 Git에 올리지 않는다.

Caddy가 인증서를 발급·갱신하고 HTTP를 HTTPS로 연결한다. IP 기반 sslip.io 주소를 사용하면 외부 DNS와 해당 IP에 의존한다. 서비스 주소를 유지해야 하는 기간에는 서버의 공인 IP가 바뀌지 않도록 주의한다. 주소를 변경할 때는 DNS, 인증서, 애플리케이션 Origin과 프런트엔드 빌드 주소를 함께 점검한다.

## 새 버전 배포

로컬에 JDK 21, Node.js 22 이상과 Linux AMD64 이미지를 빌드할 수 있는 Docker가 필요하다. [배포 스크립트](../scripts/deploy.sh)는 테스트와 빌드를 마친 두 이미지를 압축해 전송하고 Compose 및 Caddy 설정을 복사한다. 기존 설정, DB 백업, 현재 실행 이미지 태그와 남은 디스크를 먼저 확인한다.

```sh
SSH_KEY=/path/to/key.pem SITE_HOST=your-domain.example \
  bash scripts/deploy.sh ec2-user@host release-tag
```

배포 명령에서 지정한 `RELEASE`는 해당 명령에만 적용된다. **배포 검증 후 서버 `.env.production`의 `RELEASE`도 실제 실행 태그와 맞춘다.** 불일치하면 나중에 Compose를 실행할 때 의도하지 않은 이미지로 바뀔 수 있다.

## 정상 동작 확인

서버에서 실행한다. 공유할 로그에 비밀키, 쿠키, 요청 원문이 포함되지 않았는지 먼저 확인한다.

```sh
cd /opt/dasibom
sudo docker compose --env-file .env.production -f compose.production.yaml ps
sudo docker compose --env-file .env.production -f compose.production.yaml logs --tail 80 backend frontend caddy
df -h /
sudo docker system df
```

외부 네트워크에서 실제 호스트명을 넣어 확인한다.

```sh
host=your-domain.example
curl -fsSI "http://$host/"
curl -fsS "https://$host/api/health"
openssl s_client -connect "$host:443" -servername "$host" </dev/null 2>/dev/null | openssl x509 -noout -dates
```

| 항목 | 기대 결과와 이상 시 확인할 곳 |
| --- | --- |
| 접속과 인증서 | HTTP 요청이 HTTPS로 이동한다. 갱신 시 Caddy의 성공 기록과 실제 도메인에 적용된 인증서 만료일을 함께 대조한다. |
| 애플리케이션 | 컨테이너 4개가 실행 중이고 상태 API가 `UP`을 반환한다. 홈 사진을 눌러 상세 화면으로 이동하고 지도와 날짜표도 별도로 확인한다. |
| 관광 데이터 | 응답이 비면 같은 지역의 여행지 목록으로 이어지는지 확인한다. 요청 실패가 반복되면 API 승인 상태, 할당량과 호출 결과를 확인한다. |
| 디스크 | 사용률 85% 이상 또는 여유 1GiB 미만이면 원인을 확인한다. 이미지의 공유 레이어와 복구용 태그를 구분한다. Compose 로그는 각 서비스당 5MB 파일 2개로 제한한다. |

## 이전 버전으로 복구

이전 버전의 백엔드와 프런트엔드 이미지가 모두 남아 있는지, DB 스키마와 호환되는지 확인한다. 서버의 `.env.production`에서 `RELEASE`를 확인한 이전 태그로 바꾼 뒤 다음 명령을 실행하고 위 점검을 반복한다.

```sh
cd /opt/dasibom
sudo docker compose --env-file .env.production -f compose.production.yaml up -d --wait --wait-timeout 240
```

이미지를 되돌려도 DB 스키마는 자동으로 복구되지 않는다. `mysql_data`는 지역 코드·좋아요 등을, `caddy_data`는 인증서 상태를 보존한다. **운영 서버에서 `docker compose down -v`를 실행하면 이 볼륨들이 삭제된다.** DB와 인증서 저장소는 디스크 정리 대상에서 제외한다.
