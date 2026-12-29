// The server's message, or a general one when the server can't be reached
export const errorMessage = (error) =>
  error?.response?.data?.message || "Something went wrong. Please try again.";

export const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1);
