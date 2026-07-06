import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = searchParams.get("page") || "1";
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://backend.kamalhousing.com/api";
    const cookies = request.headers.get("cookie") || "";
    const backendUrl = `${API_BASE_URL}/property/pagination?page=${page}`;
    
    const response = await fetch(backendUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Cookie": cookies,
      },
      credentials: "include",
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { message: errorText || `HTTP ${response.status}` };
      }
      return NextResponse.json(
        { success: false, message: errorData.message || `Backend error: ${response.status}` },
        { status: response.status }
      );
    }
    
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Failed to fetch properties" },
      { status: 500 }
    );
  }
}
