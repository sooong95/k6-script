import http from "k6/http";
import { sleep, check } from "k6";

// 부하 생성 옵션
export const options = {
  stages: [
    { duration: "10m", target: 1000 }, // 10분 동안 100 VU로 ramp-up
  ],
};

// 각 VU별 토큰 저장
let tokens = {};

// 로그인 함수
function login() {
  if (tokens[__VU]) return tokens[__VU];

  let res = http.post(
    "http://sj-alb-1224282978.ap-northeast-2.elb.amazonaws.com:80/sj-member-service/member/login",
    JSON.stringify({ email: "test@gmail.com", password: "password" }),
    { headers: { "Content-Type": "application/json" } }
  );

  let body = JSON.parse(res.body);
  tokens[__VU] = body.token || body.accessToken || body.data?.token;
  return tokens[__VU];
}

export default function () {
  // -----------------------
  // 1️⃣ 로그인
  // -----------------------
  let t = login();

  // -----------------------
  // 2️⃣ 샵 검색
  // -----------------------
  let shopPayload = {
    //itemCategoryName: [],
    grade: 0,
    reviewsCount: 0,
    wishlistCount: 0,
    sortField: "grade",
    sortOrder: "desc",
  };

  http.post(
    "http://sj-alb-1224282978.ap-northeast-2.elb.amazonaws.com:80/sj-shop-service/shopSearch?page=2&size=50",
    JSON.stringify(shopPayload),
    { headers: { "Content-Type": "application/json" } }
  );

  // -----------------------
  // 3️⃣ 리뷰 검색
  // -----------------------
  http.get(
    "http://sj-alb-1224282978.ap-northeast-2.elb.amazonaws.com:80/sj-review-service/review/1/reviews?page=3&size=50"
  );

  // -----------------------
  // 4️⃣ 주문 생성 (로그인 필요)
  // -----------------------
  let orderPayload = {
    orderShopList: [
      {
        shopId: 1,
        orderItemList: [{ itemId: 1, quantity: 4 }],
      },
      {
        shopId: 2,
        orderItemList: [
          { itemId: 2, quantity: 2 },
          { itemId: 3, quantity: 1 },
        ],
      },
    ],
  };

  let orderRes = http.post(
    "http://sj-alb-1224282978.ap-northeast-2.elb.amazonaws.com:80/sj-ordering-service/order",
    JSON.stringify(orderPayload),
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${t}`,
      },
    }
  );

  check(orderRes, { "order ok": (r) => r.status === 200 });

  // -----------------------
  // 5️⃣ 리뷰 작성 (로그인 필요)
  // -----------------------
  let randomGrade = (Math.random() * (5.0 - 1.0) + 1.0).toFixed(1);

  let reviewPayload = {
    orderId: "1",
    reviewTitle: "리뷰",
    content: "리뷰 테스트",
    grade: randomGrade,
    image: http.file(new ArrayBuffer(10), "dummy.png", "image/png"),
  };

  let reviewRes = http.post(
    "http://sj-alb-1224282978.ap-northeast-2.elb.amazonaws.com:80/sj-review-service/review/1",
    reviewPayload,
    {
      headers: {
        Authorization: `Bearer ${t}`,
      },
    }
  );

  check(reviewRes, { "review ok": (r) => r.status === 200 });

  sleep(1);
}
