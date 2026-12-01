import React from "react";
import { render, screen } from "@testing-library/react";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import OccupationalCertificate from "./index";

const base = {
  id: 7,
  reference_no: "2027-OP-ON-03664",
  uploaded_file: { id_picture: "x.jpg" },
  order_of_payment: {
    payment_detail: { or_no: "2975068", created_at: "2026-07-01T08:00:00Z" },
  },
};
const personFields = {
  fname: "JOSHUA",
  mname: "PALMA",
  lname: "PULIDO",
  suffix: "III",
  sex: "MALE",
};
const details = {
  birthdate: "2000-06-01",
  emergency_contact_name: "RAFLYN BANATE",
  emergency_contact_relationship: "FRIEND",
  emergency_contact_number: "0988-657-8678",
};
const occupation = {
  company_name: "STAR MAGIC TALENT AGENCY",
  position: "GRAPHIC DESIGNER",
  employeer_address: "J. SATORRE, BUTUAN CITY",
};

describe("OccupationalCertificate", () => {
  beforeAll(() => {
    new MockAdapter(axios).onGet("/api/admin/attachment").reply(404);
  });

  test("individual: renders title-cased data and emergency contact", () => {
    render(
      <OccupationalCertificate
        applicationDetails={{
          ...base,
          user: {
            ...personFields,
            account_type: "individual",
            user_details: details,
            user_addresses: [{ full_address: "HOLY REDEEMER, BUTUAN CITY" }],
            user_occupation_details: occupation,
          },
        }}
      />,
    );
    expect(screen.getByText("Joshua Palma Pulido III")).toBeInTheDocument();
    expect(screen.getByText("Graphic Designer")).toBeInTheDocument();
    expect(screen.getByText("Star Magic Talent Agency")).toBeInTheDocument();
    expect(screen.getByText("June 1, 2000")).toBeInTheDocument();
    expect(screen.getByText("Raflyn Banate")).toBeInTheDocument();
    expect(screen.getByText("Friend")).toBeInTheDocument();
    expect(screen.getByText("0988-657-8678")).toBeInTheDocument();
    expect(screen.getByText("2975068")).toBeInTheDocument();
  });

  test("company member: reads the *_morph relations", () => {
    render(
      <OccupationalCertificate
        applicationDetails={{
          ...base,
          user: { account_type: "company" },
          corporation_member: {
            ...personFields,
            user_details_morph: details,
            user_addresses_morph: [{ full_address: "LIBERTAD, BUTUAN CITY" }],
            user_occupation_details_morph: occupation,
          },
        }}
      />,
    );
    expect(screen.getByText("Joshua Palma Pulido III")).toBeInTheDocument();
    expect(screen.getByText("Libertad, Butuan City")).toBeInTheDocument();
    expect(screen.getByText("Raflyn Banate")).toBeInTheDocument();
  });

  test("old records without emergency contact still render", () => {
    render(
      <OccupationalCertificate
        applicationDetails={{
          ...base,
          user: {
            ...personFields,
            account_type: "individual",
            user_details: { birthdate: "2000-06-01" },
          },
        }}
      />,
    );
    expect(screen.getByText("Emergency Contact")).toBeInTheDocument();
  });
});
