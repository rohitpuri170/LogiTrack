package com.example.demo.service.impl;

import com.example.demo.dto.CreateShipmentRequest;
import com.example.demo.dto.ShipmentDTO;
import com.example.demo.entity.*;
import com.example.demo.exception.BadRequestException;
import com.example.demo.exception.DuplicateResourceException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.*;
import com.example.demo.security.CurrentUser;
import com.example.demo.service.NotificationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ShipmentServiceImplTest {

    @Mock private ShipmentRepository shipmentRepository;
    @Mock private ShipmentHistoryRepository historyRepository;
    @Mock private DeliveryRepository deliveryRepository;
    @Mock private CustomerRepository customerRepository;
    @Mock private WarehouseRepository warehouseRepository;
    @Mock private NotificationService notifications;
    @Mock private CurrentUser currentUser;

    @InjectMocks
    private ShipmentServiceImpl service;

    private static CreateShipmentRequest request(String trackingNumber) {
        return new CreateShipmentRequest(trackingNumber, "Rohit", "Ali", "Karachi", "Lahore", null, null, null, null, null);
    }

    private static Shipment shipment(ShipmentStatus status) {
        return Shipment.builder().id(1L).trackingNumber("TRK100").status(status).build();
    }

    @Test
    void createGeneratesUniqueTrackingNumberWhenBlank() {
        when(shipmentRepository.existsByTrackingNumber(anyString())).thenReturn(false);
        when(shipmentRepository.save(any(Shipment.class))).thenAnswer(i -> i.getArgument(0));

        ShipmentDTO dto = service.createShipment(request(null));

        assertTrue(dto.getTrackingNumber().startsWith("LT-"));
        assertEquals(ShipmentStatus.CREATED, dto.getStatus());
        verify(historyRepository).save(any(ShipmentHistory.class));
    }

    @Test
    void createRejectsDuplicateTrackingNumber() {
        when(shipmentRepository.existsByTrackingNumber("TRK001")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> service.createShipment(request("trk001")));
        verify(shipmentRepository, never()).save(any());
    }

    @Test
    void validStatusChangeIsSavedWithHistory() {
        Shipment s = shipment(ShipmentStatus.CREATED);
        when(shipmentRepository.findById(1L)).thenReturn(Optional.of(s));

        ShipmentDTO dto = service.updateStatus(1L, ShipmentStatus.PICKED_UP, "Picked up at depot", null);

        assertEquals(ShipmentStatus.PICKED_UP, dto.getStatus());
        verify(shipmentRepository).save(s);
        verify(historyRepository).save(any(ShipmentHistory.class));
    }

    @Test
    void invalidTransitionIsRejectedAndNothingIsWritten() {
        when(shipmentRepository.findById(1L)).thenReturn(Optional.of(shipment(ShipmentStatus.CREATED)));

        assertThrows(BadRequestException.class, () -> service.updateStatus(1L, ShipmentStatus.DELIVERED, null, null));
        verify(historyRepository, never()).save(any());
        verify(shipmentRepository, never()).save(any());
    }

    @Test
    void sameStatusIsRejected() {
        when(shipmentRepository.findById(1L)).thenReturn(Optional.of(shipment(ShipmentStatus.CREATED)));

        assertThrows(BadRequestException.class, () -> service.updateStatus(1L, ShipmentStatus.CREATED, null, null));
    }

    @Test
    void deleteRemovesDeliveryAndHistoryFirst() {
        Shipment s = shipment(ShipmentStatus.CREATED);
        when(shipmentRepository.findById(1L)).thenReturn(Optional.of(s));

        service.deleteShipment(1L);

        verify(deliveryRepository).deleteByShipment(s);
        verify(historyRepository).deleteByShipment(s);
        verify(shipmentRepository).delete(s);
    }

    @Test
    void getByIdThrowsWhenMissing() {
        when(shipmentRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> service.getShipmentById(99L));
    }

    @Test
    void customerCannotReadSomeoneElsesShipment() {
        User me = User.builder().id(5L).role(Role.ROLE_CUSTOMER).email("me@x.com").build();
        User other = User.builder().id(6L).role(Role.ROLE_CUSTOMER).email("other@x.com").build();
        Shipment s = shipment(ShipmentStatus.CREATED);
        s.setCustomer(Customer.builder().id(2L).name("Other").user(other).build());
        when(shipmentRepository.findById(1L)).thenReturn(Optional.of(s));
        when(currentUser.require()).thenReturn(me);

        assertThrows(ResourceNotFoundException.class, () -> service.getShipmentById(1L));
    }

    @Test
    void customerCanReadOwnShipment() {
        User me = User.builder().id(5L).role(Role.ROLE_CUSTOMER).email("me@x.com").build();
        Shipment s = shipment(ShipmentStatus.CREATED);
        s.setCustomer(Customer.builder().id(2L).name("Me").user(me).build());
        when(shipmentRepository.findById(1L)).thenReturn(Optional.of(s));
        when(currentUser.require()).thenReturn(me);

        assertEquals("TRK100", service.getShipmentById(1L).getTrackingNumber());
    }
}
