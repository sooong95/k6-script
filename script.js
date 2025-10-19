import http from "k6/http";
import { sleep, check } from "k6";

// 부하 생성 옵션
export const options = {
  stages: [{ duration: "10m", target: 100 }],
};

// 각 VU(가상 유저)별로 토큰을 저장할 변수
let tokens = {}; // ✅ tokens 로 선언

function login() {
  if (tokens[__VU]) return tokens[__VU];

  let res = http.post(
    "http://192.168.219.105:8080/sj-member-service/member/login",
    JSON.stringify({ email: "test@gmail.com", password: "password" }),
    { headers: { "Content-Type": "application/json" } }
  );

  let body = JSON.parse(res.body);
  tokens[__VU] = body.token || body.accessToken || body.data?.token;
  return tokens[__VU];
}

export default function () {
  let random = Math.random();

  if (random < 0.05) {
    // 5% 로그인 (테스트용: 로그인만 호출할 수도 있음)
    login();
  } else if (random < 0.55) {
    // 50% shop 검색
    let shopPayload = {
      //itemCategoryName: [],
      grade: 0,
      reviewsCount: 0,
      wishlistCount: 0,
      sortField: "grade",
      sortOrder: "desc",
    };

    let shopRes = http.post(
      "http://192.168.219.105:8080/sj-shop-service/shopSearch?page=2&size=50",
      JSON.stringify(shopPayload),
      { headers: { "Content-Type": "application/json" } }
    );

    console.log(`shopSearch response: ${shopRes.status}`);
  } else if (random < 0.85) {
    // 30% 리뷰 검색
    let reviewSearchRes = http.get(
      "http://192.168.219.105:8080/sj-review-service/review/1/reviews?page=3&size=50"
    );
    console.log(`reviewSearch response: ${reviewSearchRes.status}`);
  } else if (random < 0.95) {
    // 10% 주문 (로그인 필요)
    let t = login();
    let res = http.post(
      "http://192.168.219.105:8080/sj-ordering-service/order",
      JSON.stringify({
        orderShopList: [
          {
            shopId: 1,
            orderItemList: [
              {
                itemId: 1,
                quantity: 4,
              },
            ],
          },
          {
            shopId: 2,
            orderItemList: [
              {
                itemId: 2,
                quantity: 2,
              },
              {
                itemId: 3,
                quantity: 1,
              },
            ],
          },
        ],
      }),
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${t}`,
        },
      }
    );

    check(res, { "order ok": (r) => r.status === 200 });
  } else {
    // 5% 리뷰 작성 (로그인 필요)
    let t = login();
    let randomGrade = (Math.random() * (5.0 - 1.0) + 1.0).toFixed(1);

    // multipart/form-data 페이로드는 단순히 객체로 구성
    let payload = {
      orderId: "1",
      reviewTitle: "리뷰",
      content: "리뷰 테스트",
      grade: randomGrade,
      // 더미 파일 업로드 (실제 파일은 open() 함수 사용)
      image: http.file(new ArrayBuffer(10), "dummy.png", "image/png"),
      // 예시: 실제 파일 업로드
      // image: http.file(open("./test.png", "b"), "test.png", "image/png"),
    };

    let res = http.post(
      "http://192.168.219.105:8080/sj-review-service/review/1",
      payload,
      {
        headers: {
          Authorization: `Bearer ${t}`, // 토큰 추가
        },
      }
    );

    check(res, { "review ok": (r) => r.status === 200 });
  }

  sleep(1);
}
