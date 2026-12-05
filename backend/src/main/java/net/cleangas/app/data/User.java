package net.cleangas.app.data;

import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Getter
    private Long id;

    @NotBlank
    @Email
    @Column(nullable = false, unique = true)
    @Getter
    private String email;

    @NotBlank
    @Column(nullable = false, unique = true, length = 50)
    @Getter
    private String alias;

    @Setter
    @Column(name = "password_hash", length = 100)
    @Getter
    private String passwordHash;

    protected User() {

    }

    public User(String email, String alias) {
        this.email = email;
        this.alias = alias;
    }

    public User(String email, String alias, String passwordHash) {
        this.email = email;
        this.alias = alias;
        this.passwordHash = passwordHash;
    }

}
