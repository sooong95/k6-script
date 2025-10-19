import http from "k6/http";
import { sleep } from "k6";

export const options = {
  // 부하를 생성하는 단계(stages)를 설정
  // 10 분에 걸쳐서 vus가 1000에 도달하도록 설정
  stages: [{ duration: "10m", target: 1000 }],
};

export default function () {
  let random = Math.random();
  // 100명 중 35명의 비율로 작업
  if (random < 0.35) {
    http.get(
      "http://192.168.219.105:8080/sj-review-service/review/1/reviews?page=3&size=50"
    );
  } else {
    // 100명 중 65명의 비율로 작업
    http.get(
      "http://192.168.219.105:8080/sj-shop-service/shopSearch?page=2&size=50"
    );
  }

  sleep(1);
}
