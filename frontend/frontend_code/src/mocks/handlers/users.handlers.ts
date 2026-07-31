import { http, HttpResponse } from "msw";
import { mockUsers } from "../data/users.data";

export const usersHandlers = [
  http.get("*/api/v1/users", ({ request }) => {
    const url = new URL(request.url);
    const role = url.searchParams.get("role");
    let list = mockUsers;
    if (role) {
      list = list.filter((u) => u.role === role);
    }
    return HttpResponse.json(list);
  }),

  http.get("*/api/v1/users/:id", ({ params }) => {
    const id = Number(params.id);
    const user = mockUsers.find((u) => u.id === id) || mockUsers[0];
    return HttpResponse.json(user);
  }),
];
