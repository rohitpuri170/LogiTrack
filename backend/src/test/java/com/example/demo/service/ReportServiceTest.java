package com.example.demo.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ReportServiceTest {

    @Test
    void plainValuesAreUnchanged() {
        assertEquals("Karachi", ReportService.cell("Karachi"));
        assertEquals("", ReportService.cell(null));
    }

    @Test
    void commasAndQuotesAreEscaped() {
        assertEquals("\"Smith, John\"", ReportService.cell("Smith, John"));
        assertEquals("\"say \"\"hi\"\"\"", ReportService.cell("say \"hi\""));
    }

    @Test
    void formulaInjectionIsNeutralised() {
        assertEquals("'=SUM(A1:A2)", ReportService.cell("=SUM(A1:A2)"));
        assertEquals("'@cmd", ReportService.cell("@cmd"));
    }
}
